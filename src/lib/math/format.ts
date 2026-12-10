/**
 * Round half away from zero (like SymPy/Decimal ROUND_HALF_UP) and write a decimal comma.
 * roundHalfUp(53.1301, 2) → "53,13", roundHalfUp(-135, 2) → "-135,00"
 */
export function roundHalfUp(value: number, decimals: number): string {
  const factor = 10 ** decimals;
  const scaled = Math.abs(value) * factor;
  // tiny nudge so that 2.675 (stored as 2.67499…) still rounds up like the exact decimal would
  const rounded = Math.floor(scaled + 0.5 + 1e-9) / factor;
  const signed = value < 0 && rounded !== 0 ? -rounded : rounded;
  return signed.toFixed(decimals).replace(".", ",");
}

/** "-135,00" → "−135", "53,13" → "53,13": drop zero decimals, use a true minus sign. */
export function displayNumber(fixed: string): string {
  const trimmed = fixed.replace(/,0+$/, "");
  return trimmed.replace(/^-/, "−");
}

/** Write a+bi the way the course does: 3 + 4i, −1 + i, −2 − 2i, 5i, −4, 0. */
export function complexText(a: number, b: number): string {
  const minus = "−";
  const bAbs = Math.abs(b);
  const bPart = bAbs === 1 ? "i" : `${bAbs}i`;
  if (b === 0) return a < 0 ? `${minus}${-a}` : `${a}`;
  if (a === 0) return b < 0 ? `${minus}${bPart}` : bPart;
  const aText = a < 0 ? `${minus}${-a}` : `${a}`;
  return `${aText} ${b < 0 ? minus : "+"} ${bPart}`;
}

/** Same as complexText but as TeX. */
export function complexTex(a: number, b: number): string {
  return complexText(a, b).replaceAll("−", "-");
}
