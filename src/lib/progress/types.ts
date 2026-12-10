import type { Ability } from "@/lib/spec/schema";

/** One submitted answer. Everything else (proofs, statuses) is computed from these. */
export interface Attempt {
  id: string;
  lessonId: string;
  exerciseId: string;
  ability: Ability;
  /** ISO time */
  at: string;
  answers: Record<string, string>;
  correct: boolean;
  hintsUsed: number;
  solutionOpened: boolean;
  /** Fact keys of typical mistakes that matched. */
  mistakes: string[];
}

export interface Proof {
  lessonId: string;
  ability: Ability;
  at: string;
  /** Attempts that proved it, or "dev-seed" for the developer setting. */
  source: { kind: "attempts"; attemptIds: string[] } | { kind: "dev-seed" };
}

export interface ProgressData {
  version: 1;
  attempts: Attempt[];
}

export const EMPTY_PROGRESS: ProgressData = { version: 1, attempts: [] };

export type AbilityState = "offen" | "nachgewiesen" | "unsicher";

/** The six lesson statuses of the brief. "gemeistert" and "unsicher" need reviews, which come later. */
export type LessonStatus = "gesperrt" | "offen" | "in-arbeit" | "nachgewiesen" | "gemeistert" | "unsicher";
