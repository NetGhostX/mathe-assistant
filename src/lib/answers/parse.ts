/**
 * Read a typed answer: MathLive LaTeX ("\sqrt{2}", "1{,}414", "\frac{3\pi}{4}",
 * "135^{\circ}") or plain text ("√2", "1.414", "3π/4", "135°").
 *
 * The result is a real number. Degrees are turned into radians, so 135° and
 * 3π/4 give the same value. Letters other than π make the answer unreadable.
 */

export interface ParsedAnswer {
  /** The value; anything with a degree sign is in radians. */
  value: number;
  /** Most decimal places of any decimal number typed (0 = none). */
  decimals: number;
  hasDegree: boolean;
  hasPi: boolean;
}

export class UnreadableAnswer extends Error {}

type Token =
  | { kind: "num"; text: string }
  | { kind: "op"; text: "+" | "-" | "*" | "/" | "^" | "(" | ")" | "{" | "}" | "°" }
  | { kind: "fn"; text: "sqrt" | "frac" | "pi" };

function normalise(src: string): string {
  return src
    .replace(/\\placeholder(\[[^\]]*\])?\{\}/g, "")
    .replace(/\{,\}/g, ",")
    .replace(/[−–]/g, "-")
    .replace(/\\left|\\right/g, "")
    .replace(/\\(cdot|times)/g, "*")
    .replace(/[·×]/g, "*")
    .replace(/\\div/g, "/")
    .replace(/:/g, "/")
    .replace(/\^\{\\circ\}|\^\\circ|\\degree|\\circ/g, "°")
    .replace(/\\[dt]frac/g, "\\frac")
    .replace(/\\mathrm\{([^}]*)\}|\\text\{([^}]*)\}/g, "$1$2")
    .replace(/\\[,;:! ]|\\quad|\\qquad|~/g, " ")
    .trim();
}

function tokenise(src: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const rest = src.slice(i);
    const ch = src[i] ?? "";
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    const num = /^\d+(?:[.,]\d+)?/.exec(rest);
    if (num) {
      tokens.push({ kind: "num", text: num[0] });
      i += num[0].length;
      continue;
    }
    const fn = /^(?:\\sqrt|sqrt|√|\\frac|\\pi|pi|π)/.exec(rest);
    if (fn) {
      const t = fn[0];
      tokens.push({ kind: "fn", text: t.includes("sqrt") || t === "√" ? "sqrt" : t.includes("frac") ? "frac" : "pi" });
      i += t.length;
      continue;
    }
    if ("+-*/^(){}°".includes(ch)) {
      tokens.push({ kind: "op", text: ch as "+" });
      i++;
      continue;
    }
    if (ch === "[" || ch === "]") {
      tokens.push({ kind: "op", text: ch === "[" ? "(" : ")" });
      i++;
      continue;
    }
    throw new UnreadableAnswer(`Unbekanntes Zeichen: ${rest.slice(0, 6)}`);
  }
  return tokens;
}

class Parser {
  private i = 0;
  decimals = 0;
  hasDegree = false;
  hasPi = false;

  constructor(private tokens: Token[]) {}

  private peek(): Token | undefined {
    return this.tokens[this.i];
  }

  private take(text?: string): Token {
    const t = this.tokens[this.i];
    if (!t || (text !== undefined && t.text !== text)) throw new UnreadableAnswer(`Erwartet ${text ?? "mehr"}`);
    this.i++;
    return t;
  }

  parse(): number {
    if (this.tokens.length === 0) throw new UnreadableAnswer("leer");
    const v = this.expr();
    if (this.peek()) throw new UnreadableAnswer("Rest übrig");
    return v;
  }

  private expr(): number {
    let sign = 1;
    const first = this.peek();
    if (first?.kind === "op" && (first.text === "-" || first.text === "+")) {
      this.take();
      sign = first.text === "-" ? -1 : 1;
    }
    let v = sign * this.term();
    for (let t = this.peek(); t?.kind === "op" && (t.text === "+" || t.text === "-"); t = this.peek()) {
      this.take();
      const rhs = this.term();
      v = t.text === "+" ? v + rhs : v - rhs;
    }
    return v;
  }

  private startsAtom(t: Token | undefined): boolean {
    if (!t) return false;
    if (t.kind === "num" || t.kind === "fn") return true;
    return t.text === "(" || t.text === "{";
  }

  private term(): number {
    let v = this.power();
    for (;;) {
      const t = this.peek();
      if (t?.kind === "op" && (t.text === "*" || t.text === "/")) {
        this.take();
        const rhs = this.power();
        v = t.text === "*" ? v * rhs : v / rhs;
      } else if (this.startsAtom(t)) {
        v *= this.power();
      } else {
        return v;
      }
    }
  }

  private power(): number {
    let v = this.atom();
    if (this.peek()?.text === "^") {
      this.take();
      v = v ** this.argument();
    }
    if (this.peek()?.text === "°") {
      this.take();
      this.hasDegree = true;
      v = (v * Math.PI) / 180;
    }
    return v;
  }

  /** A TeX argument: {…}, a single digit (\frac34, \sqrt2), or an atom. */
  private argument(): number {
    const t = this.peek();
    if (t?.text === "{") {
      this.take();
      const v = this.expr();
      this.take("}");
      return v;
    }
    if (t?.kind === "num" && /^\d{2,}$/.test(t.text)) {
      // "\frac34": the first digit is the argument, the rest stays for later
      this.tokens.splice(this.i, 1, { kind: "num", text: t.text[0] ?? "" }, { kind: "num", text: t.text.slice(1) });
    }
    return this.atom();
  }

  private atom(): number {
    const t = this.peek();
    if (!t) throw new UnreadableAnswer("Ende zu früh");
    if (t.kind === "num") {
      this.take();
      const parts = t.text.split(/[.,]/);
      if (parts.length === 2) this.decimals = Math.max(this.decimals, parts[1]?.length ?? 0);
      return Number(t.text.replace(",", "."));
    }
    if (t.kind === "fn") {
      this.take();
      if (t.text === "pi") {
        this.hasPi = true;
        return Math.PI;
      }
      if (t.text === "sqrt") {
        const v = this.argument();
        if (v < 0) throw new UnreadableAnswer("Wurzel aus negativer Zahl");
        return Math.sqrt(v);
      }
      const num = this.argument();
      const den = this.argument();
      return num / den;
    }
    if (t.text === "(" || t.text === "{") {
      this.take();
      const v = this.expr();
      this.take(t.text === "(" ? ")" : "}");
      return v;
    }
    throw new UnreadableAnswer(`Unerwartet: ${t.text}`);
  }
}

export function parseAnswer(src: string): ParsedAnswer {
  const p = new Parser(tokenise(normalise(src)));
  const value = p.parse();
  if (!Number.isFinite(value)) throw new UnreadableAnswer("keine endliche Zahl");
  return { value, decimals: p.decimals, hasDegree: p.hasDegree, hasPi: p.hasPi };
}

/** Is the answer empty (nothing typed, or only MathLive placeholders)? */
export function isBlank(src: string): boolean {
  return normalise(src).replace(/\s/g, "") === "";
}
