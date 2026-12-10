import { describe, expect, it } from "vitest";

import grid from "@content/checks/lab-grid.json";
import { absTex, readout } from "@/lib/math/complex";
import { complexText, displayNumber } from "@/lib/math/format";

describe("lab readout matches SymPy for every whole-number point", () => {
  it(`covers ${grid.points.length} points`, () => {
    expect(grid.points.length).toBe((2 * grid.range + 1) ** 2);
  });

  it.each(grid.points.map((p) => [`${p.a}, ${p.b}`, p] as const))("z = %s", (_, p) => {
    const r = readout(p.a, p.b);
    expect({
      a: r.a,
      b: r.b,
      absSquared: r.absSquared,
      absFactor: r.absFactor,
      absRadicand: r.absRadicand,
      absApprox: r.absApprox,
      quadrant: r.quadrant,
      argDeg: r.argDeg,
      argRad: r.argRad,
      arctanDeg: r.arctanDeg,
    }).toEqual(p);
  });
});

describe("display", () => {
  it("writes exact Beträge", () => {
    expect(absTex(readout(3, 4))).toBe("5");
    expect(absTex(readout(-1, 1))).toBe("\\sqrt{2}");
    expect(absTex(readout(-2, -2))).toBe("2\\sqrt{2}");
  });

  it("writes numbers and complex numbers the German way", () => {
    expect(displayNumber("-135,00")).toBe("−135");
    expect(displayNumber("53,13")).toBe("53,13");
    expect(complexText(-1, 1)).toBe("−1 + i");
    expect(complexText(-2, -2)).toBe("−2 − 2i");
    expect(complexText(0, 5)).toBe("5i");
    expect(complexText(-4, 0)).toBe("−4");
    expect(complexText(0, -1)).toBe("−i");
  });
});
