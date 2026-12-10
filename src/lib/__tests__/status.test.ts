import { describe, expect, it } from "vitest";

import { devSeedProofs } from "@/lib/progress/devSeed";
import { chapterStates, proofsFromAttempts, statusLine } from "@/lib/progress/status";
import type { Attempt } from "@/lib/progress/types";
import { getChapter } from "@/lib/spec/load";

const chapter = getChapter("03")!;

function attempt(partial: Partial<Attempt>): Attempt {
  return {
    id: crypto.randomUUID(),
    lessonId: "3.3",
    exerciseId: "3.3-anwenden-1",
    ability: "anwenden",
    at: new Date().toISOString(),
    answers: {},
    correct: true,
    hintsUsed: 0,
    solutionOpened: false,
    mistakes: [],
    ...partial,
  };
}

describe("lesson statuses", () => {
  it("with no progress, only 3.1 is open and everything else is locked", () => {
    const states = chapterStates(chapter, []);
    expect(states.map((s) => [s.id, s.status])).toEqual([
      ["3.1", "offen"],
      ["3.2", "gesperrt"],
      ["3.3", "gesperrt"],
      ["3.4", "gesperrt"],
      ["3.5", "gesperrt"],
      ["3.6", "gesperrt"],
    ]);
    expect(statusLine(states[2]!)).toBe("Gesperrt · Braucht 3.2");
    expect(statusLine(states[5]!)).toBe("Gesperrt · Braucht 3.4 und 3.5");
  });

  it("with the dev seed, 3.3 is open and 3.4 needs 3.3", () => {
    const states = chapterStates(chapter, devSeedProofs());
    const byId = Object.fromEntries(states.map((s) => [s.id, s]));
    expect(byId["3.1"]?.status).toBe("nachgewiesen");
    expect(byId["3.2"]?.status).toBe("nachgewiesen");
    expect(byId["3.3"]?.status).toBe("offen");
    expect(statusLine(byId["3.4"]!)).toBe("Gesperrt · Braucht 3.3");
  });

  it("a correct self-check proves Anwenden and makes 3.3 'In Arbeit · 1 von 4'", () => {
    const proofs = [...devSeedProofs(), ...proofsFromAttempts([attempt({})])];
    const s33 = chapterStates(chapter, proofs).find((s) => s.id === "3.3")!;
    expect(s33.abilities.anwenden).toBe("nachgewiesen");
    expect(s33.abilities.verstehen).toBe("offen");
    expect(s33.status).toBe("in-arbeit");
    expect(statusLine(s33)).toBe("In Arbeit · 1 von 4");
  });

  it("wrong answers, hints or an opened solution prove nothing", () => {
    const proofs = proofsFromAttempts([
      attempt({ correct: false }),
      attempt({ hintsUsed: 1 }),
      attempt({ solutionOpened: true }),
    ]);
    expect(proofs).toEqual([]);
  });

  it("3.4 stays locked until all four abilities of 3.3 are proven", () => {
    const proofs = [...devSeedProofs(), ...proofsFromAttempts([attempt({})])];
    expect(chapterStates(chapter, proofs).find((s) => s.id === "3.4")?.status).toBe("gesperrt");
  });
});
