import { MASTERY } from "@/config/mastery";
import { ABILITIES, type Ability, type Chapter } from "@/lib/spec/schema";

import type { AbilityState, Attempt, LessonStatus, Proof } from "./types";

/** Proofs that follow from the stored attempts under the rules in config/mastery.ts. */
export function proofsFromAttempts(attempts: Attempt[]): Proof[] {
  const proofs: Proof[] = [];
  const byLesson = new Map<string, Attempt[]>();
  for (const a of attempts) byLesson.set(a.lessonId, [...(byLesson.get(a.lessonId) ?? []), a]);

  for (const [lessonId, list] of byLesson) {
    const sorted = [...list].sort((x, y) => x.at.localeCompare(y.at));
    const rule = MASTERY.anwenden;
    const seen = new Set<string>();
    const counted: Attempt[] = [];
    for (const a of sorted) {
      if (a.ability !== "anwenden") continue;
      const firstTry = !seen.has(a.exerciseId);
      seen.add(a.exerciseId);
      const clean = a.correct && a.hintsUsed === 0 && !a.solutionOpened;
      if (clean && (firstTry || !rule.firstTryOnly)) counted.push(a);
      if (counted.length >= rule.correctAttempts) {
        const last = counted[counted.length - 1];
        proofs.push({
          lessonId,
          ability: "anwenden",
          at: last?.at ?? a.at,
          source: { kind: "attempts", attemptIds: counted.map((c) => c.id) },
        });
        break;
      }
    }
  }
  return proofs;
}

export type AbilityMap = Record<Ability, AbilityState>;

export function abilitiesFor(lessonId: string, proofs: Proof[]): AbilityMap {
  const map = Object.fromEntries(ABILITIES.map((a) => [a, "offen"])) as AbilityMap;
  for (const p of proofs) if (p.lessonId === lessonId) map[p.ability] = "nachgewiesen";
  return map;
}

export function provenCount(map: AbilityMap): number {
  return ABILITIES.filter((a) => map[a] === "nachgewiesen").length;
}

export interface LessonState {
  id: string;
  title: string;
  status: LessonStatus;
  abilities: AbilityMap;
  proven: number;
  /** Prerequisites not yet proven (why it is locked). */
  missing: string[];
  requires: string[];
}

function isProven(status: LessonStatus): boolean {
  return status === "nachgewiesen" || status === "gemeistert";
}

/**
 * Gate rule 1: a lesson opens only when every prerequisite is at least
 * Nachgewiesen and none is Unsicher. Status is never stored, only computed.
 */
export function chapterStates(chapter: Chapter, proofs: Proof[]): LessonState[] {
  const states = new Map<string, LessonState>();
  for (const lesson of chapter.lessons) {
    const abilities = abilitiesFor(lesson.id, proofs);
    const proven = provenCount(abilities);
    const missing = lesson.requires.filter((r) => {
      const s = states.get(r);
      return !s || !isProven(s.status);
    });
    let status: LessonStatus;
    if (missing.length > 0) status = "gesperrt";
    else if (proven === ABILITIES.length) status = "nachgewiesen";
    else if (proven > 0) status = "in-arbeit";
    else status = "offen";
    states.set(lesson.id, { id: lesson.id, title: lesson.title, status, abilities, proven, missing, requires: lesson.requires });
  }
  return chapter.lessons.map((l) => states.get(l.id)).filter((s): s is LessonState => Boolean(s));
}

export const STATUS_WORD: Record<LessonStatus, string> = {
  gesperrt: "Gesperrt",
  offen: "Offen",
  "in-arbeit": "In Arbeit",
  nachgewiesen: "Nachgewiesen",
  gemeistert: "Gemeistert",
  unsicher: "Unsicher",
};

/** "Braucht 3.4 und 3.5" */
export function needsText(ids: string[]): string {
  if (ids.length === 0) return "";
  if (ids.length === 1) return `Braucht ${ids[0]}`;
  return `Braucht ${ids.slice(0, -1).join(", ")} und ${ids[ids.length - 1]}`;
}

/** Status line under a lesson title, e.g. "In Arbeit · 1 von 4", "Gesperrt · Braucht 3.3". */
export function statusLine(s: LessonState): string {
  if (s.status === "gesperrt") return `Gesperrt · ${needsText(s.missing)}`;
  if (s.status === "in-arbeit") return `In Arbeit · ${s.proven} von 4`;
  return STATUS_WORD[s.status];
}

/** Lessons of the chapter that list this one as a prerequisite. */
export function opensLessons(chapter: Chapter, lessonId: string) {
  return chapter.lessons.filter((l) => l.requires.includes(lessonId));
}
