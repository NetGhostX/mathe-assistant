import { roundHalfUp } from "./format";

export type Quadrant = "I" | "II" | "III" | "IV" | "re-positiv" | "re-negativ" | "im-positiv" | "im-negativ" | "ursprung";

export interface Readout {
  a: number;
  b: number;
  absSquared: number;
  /** |z| = absFactor · √absRadicand */
  absFactor: number;
  absRadicand: number;
  absApprox: string;
  quadrant: Quadrant;
  /** Principal value atan2(b, a) in degrees, 2 decimals; null at the origin. */
  argDeg: string | null;
  argRad: string | null;
  /** arctan(b/a) in degrees, the common shortcut; null when a = 0. */
  arctanDeg: string | null;
  /** Raw angle in radians for drawing; null at the origin. */
  phi: number | null;
}

/** Split √n into k·√m with m square-free. */
export function simplifySqrt(n: number): { factor: number; radicand: number } {
  if (!Number.isInteger(n) || n < 0) throw new Error(`√${n}: nur ganze Zahlen ≥ 0`);
  if (n === 0) return { factor: 0, radicand: 1 };
  let factor = 1;
  let radicand = n;
  for (let k = Math.floor(Math.sqrt(n)); k >= 2; k--) {
    if (n % (k * k) === 0) {
      factor = k;
      radicand = n / (k * k);
      break;
    }
  }
  return { factor, radicand };
}

export function quadrantOf(a: number, b: number): Quadrant {
  if (a === 0 && b === 0) return "ursprung";
  if (b === 0) return a > 0 ? "re-positiv" : "re-negativ";
  if (a === 0) return b > 0 ? "im-positiv" : "im-negativ";
  if (a > 0) return b > 0 ? "I" : "IV";
  return b > 0 ? "II" : "III";
}

export const QUADRANT_TEXT: Record<Quadrant, { short: string; long: string }> = {
  I: { short: "I", long: "rechts oben" },
  II: { short: "II", long: "links oben" },
  III: { short: "III", long: "links unten" },
  IV: { short: "IV", long: "rechts unten" },
  "re-positiv": { short: "—", long: "auf der positiven reellen Achse" },
  "re-negativ": { short: "—", long: "auf der negativen reellen Achse" },
  "im-positiv": { short: "—", long: "auf der positiven imaginären Achse" },
  "im-negativ": { short: "—", long: "auf der negativen imaginären Achse" },
  ursprung: { short: "—", long: "im Ursprung" },
};

export function readout(a: number, b: number): Readout {
  const absSquared = a * a + b * b;
  const { factor, radicand } = simplifySqrt(absSquared);
  const origin = a === 0 && b === 0;
  const phi = origin ? null : Math.atan2(b, a);
  return {
    a,
    b,
    absSquared,
    absFactor: factor,
    absRadicand: radicand,
    absApprox: roundHalfUp(Math.sqrt(absSquared), 3),
    quadrant: quadrantOf(a, b),
    argDeg: phi === null ? null : roundHalfUp((phi * 180) / Math.PI, 2),
    argRad: phi === null ? null : roundHalfUp(phi, 3),
    arctanDeg: a === 0 ? null : roundHalfUp((Math.atan(b / a) * 180) / Math.PI, 2),
    phi,
  };
}

/** |z| exactly as TeX: 5, \sqrt{2}, 2\sqrt{2}, 0 */
export function absTex(r: Pick<Readout, "absFactor" | "absRadicand">): string {
  if (r.absRadicand === 1) return String(r.absFactor);
  return `${r.absFactor === 1 ? "" : r.absFactor}\\sqrt{${r.absRadicand}}`;
}

/** |z| exactly as plain text: 5, √2, 2√2 */
export function absText(r: Pick<Readout, "absFactor" | "absRadicand">): string {
  if (r.absRadicand === 1) return String(r.absFactor);
  return `${r.absFactor === 1 ? "" : r.absFactor}√${r.absRadicand}`;
}

/** Does the arctan(b/a) shortcut give the right angle here? */
export type ArctanVerdict = "stimmt" | "falsch" | "undefiniert" | "ursprung";

export function arctanVerdict(r: Readout): ArctanVerdict {
  if (r.quadrant === "ursprung") return "ursprung";
  if (r.arctanDeg === null) return "undefiniert";
  return r.a > 0 ? "stimmt" : "falsch";
}
