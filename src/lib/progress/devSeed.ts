import { ABILITIES } from "@/lib/spec/schema";

import type { Proof } from "./types";

/**
 * Developer seed: 3.1 and 3.2 are not built yet, but 3.3 needs 3.2.
 * In development (pnpm dev with NEXT_PUBLIC_DEV_SEED=1) these two lessons count
 * as proven so 3.3 opens. A production build never uses it.
 */
export const DEV_SEED_LESSONS = ["3.1", "3.2"] as const;

export function devSeedActive(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_DEV_SEED === "1";
}

export function devSeedProofs(): Proof[] {
  return DEV_SEED_LESSONS.flatMap((lessonId) =>
    ABILITIES.map((ability) => ({ lessonId, ability, at: "1970-01-01T00:00:00.000Z", source: { kind: "dev-seed" } as const })),
  );
}
