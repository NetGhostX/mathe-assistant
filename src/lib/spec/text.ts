import type { Fact, LessonSpec } from "./schema";

const PLACEHOLDER = /\{\{\s*([\w.]+)\s*\}\}/g;

export type Segment =
  | { kind: "text"; text: string; bold?: boolean }
  | { kind: "math"; tex: string };

function factTex(fact: Fact): string {
  return "tex" in fact ? fact.tex : fact.approx.replace(",", "{,}");
}

function factText(fact: Fact): string {
  return "text" in fact ? fact.text : fact.approx;
}

function lookup(spec: LessonSpec, key: string): Fact {
  const fact = spec.facts[key];
  if (!fact) throw new Error(`Unbekannter Wert {{${key}}} in Lektion ${spec.id}`);
  return fact;
}

/** Fill {{fact}} placeholders in a TeX string. */
export function resolveTex(spec: LessonSpec, tex: string): string {
  return tex.replace(PLACEHOLDER, (_, key: string) => factTex(lookup(spec, key)));
}

/** Fill {{fact}} placeholders in plain text (captions, labels). */
export function resolveText(spec: LessonSpec, text: string): string {
  return text.replace(PLACEHOLDER, (_, key: string) => factText(lookup(spec, key))).replace(/(^|[\s(])-(?=\d)/g, "$1−");
}

/**
 * Split rich text into plain, **bold** and $maths$ parts.
 * Placeholders inside maths get the TeX form, outside the text form.
 */
export function segments(spec: LessonSpec, source: string): Segment[] {
  const out: Segment[] = [];
  const parts = source.split(/(\$[^$]+\$)/);
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith("$") && part.endsWith("$") && part.length > 1) {
      out.push({ kind: "math", tex: resolveTex(spec, part.slice(1, -1)) });
      continue;
    }
    const boldParts = part.split(/(\*\*[^*]+\*\*)/);
    for (const b of boldParts) {
      if (!b) continue;
      if (b.startsWith("**") && b.endsWith("**")) {
        out.push({ kind: "text", text: resolveText(spec, b.slice(2, -2)), bold: true });
      } else {
        out.push({ kind: "text", text: resolveText(spec, b) });
      }
    }
  }
  return out;
}

/** Plain text with maths written out roughly, for aria-labels. */
export function plainText(spec: LessonSpec, source: string): string {
  return segments(spec, source)
    .map((s) => (s.kind === "text" ? s.text : s.tex.replace(/\\[a-z]+/g, "").replace(/[{}]/g, "")))
    .join("");
}
