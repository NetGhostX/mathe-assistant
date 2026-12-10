/**
 * Proof rules in one place, so they can be tuned later.
 *
 * For this first UI Kelvin asked for: one correct self-check answer proves
 * "Anwenden". The brief's full rule (3 fresh problems in a row, levels 1–3,
 * first try, no hints) comes with the mastery engine.
 */
export const MASTERY = {
  anwenden: {
    /** Correct attempts needed (without hints, without opening the solution). */
    correctAttempts: 1,
    /** Must the correct answer be the first try on that problem? */
    firstTryOnly: false,
  },
} as const;
