"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

import { devSeedActive, devSeedProofs } from "./devSeed";
import { proofsFromAttempts } from "./status";
import { EMPTY_PROGRESS, type Attempt, type ProgressData, type Proof } from "./types";

/** Saved in the browser for now; Supabase comes with login. */
export const STORAGE_KEY = "mathe-assistant:fortschritt:v1";

let cache: ProgressData | null = null;
let raw: string | null = null;
const listeners = new Set<() => void>();

function read(): ProgressData {
  if (typeof window === "undefined") return EMPTY_PROGRESS;
  const current = window.localStorage.getItem(STORAGE_KEY);
  if (cache && current === raw) return cache;
  raw = current;
  try {
    const parsed = current ? (JSON.parse(current) as ProgressData) : EMPTY_PROGRESS;
    cache = parsed.version === 1 && Array.isArray(parsed.attempts) ? parsed : EMPTY_PROGRESS;
  } catch {
    cache = EMPTY_PROGRESS;
  }
  return cache;
}

function write(data: ProgressData) {
  raw = JSON.stringify(data);
  cache = data;
  window.localStorage.setItem(STORAGE_KEY, raw);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useProgress() {
  const data = useSyncExternalStore(subscribe, read, () => EMPTY_PROGRESS);
  const seed = devSeedActive();
  const proofs: Proof[] = useMemo(
    () => [...(seed ? devSeedProofs() : []), ...proofsFromAttempts(data.attempts)],
    [data, seed],
  );
  const addAttempt = useCallback((attempt: Attempt) => {
    const current = read();
    write({ ...current, attempts: [...current.attempts, attempt] });
  }, []);
  const reset = useCallback(() => write(EMPTY_PROGRESS), []);
  return { attempts: data.attempts, proofs, addAttempt, reset, devSeed: seed };
}
