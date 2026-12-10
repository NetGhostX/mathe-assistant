import type { Exercise, ExerciseField, LessonSpec } from "@/lib/spec/schema";

import { isBlank, parseAnswer, UnreadableAnswer, type ParsedAnswer } from "./parse";

export type FieldVerdict =
  | { status: "leer" }
  | { status: "unlesbar" }
  | { status: "richtig"; note?: "gerundet" | "anderer-winkel" }
  | { status: "zu-grob" }
  | { status: "bekannter-fehler"; feedback: string }
  | { status: "falsch" };

export interface ExerciseVerdict {
  fields: Record<string, FieldVerdict>;
  correct: boolean;
  /** Fact keys of the typical mistakes that matched. */
  mistakes: string[];
}

const EXACT = 1e-9;
const TURN = 2 * Math.PI;

/** The value of a fact in the units the field compares in (angles: radians). */
export function factValue(spec: LessonSpec, key: string): number {
  const fact = spec.facts[key];
  if (!fact) throw new Error(`Unbekannter Wert ${key}`);
  const parsed = parseAnswer("tex" in fact ? fact.tex : fact.approx);
  return parsed.value;
}

/** In an angle field a bare number means degrees; π or ° say the unit themselves. */
function inFieldUnits(field: ExerciseField, p: ParsedAnswer): number {
  if (field.kind === "angle" && !p.hasDegree && !p.hasPi) return (p.value * Math.PI) / 180;
  return p.value;
}

/** How far a typed decimal may be from the true value and still be a correct rounding. */
function roundingTolerance(field: ExerciseField, p: ParsedAnswer): number {
  if (p.decimals === 0) return EXACT;
  const half = 0.5 * 10 ** -p.decimals;
  const degrees = field.kind === "angle" && !p.hasPi;
  return (degrees ? (half * Math.PI) / 180 : half) + EXACT;
}

function angleGap(x: number, y: number): number {
  const d = Math.abs(x - y) % TURN;
  return Math.min(d, TURN - d);
}

/** Distance between two values; angles count full turns as the same angle. */
function gap(field: ExerciseField, x: number, y: number): number {
  return field.kind === "angle" ? angleGap(x, y) : Math.abs(x - y);
}

/** Decimals needed for a rounded answer to count (1,4 for √2 is too rough). */
export const MIN_DECIMALS = 2;

export function checkField(spec: LessonSpec, field: ExerciseField, input: string): FieldVerdict {
  if (isBlank(input)) return { status: "leer" };
  let parsed: ParsedAnswer;
  try {
    parsed = parseAnswer(input);
  } catch (e) {
    if (e instanceof UnreadableAnswer) return { status: "unlesbar" };
    throw e;
  }
  const typed = inFieldUnits(field, parsed);
  const answer = factValue(spec, field.answer);
  const tol = roundingTolerance(field, parsed);

  const d = gap(field, typed, answer);
  if (d <= EXACT) {
    // same angle, possibly another turn (−225° for 135°)
    if (field.kind === "angle" && Math.abs(typed - answer) > EXACT) return { status: "richtig", note: "anderer-winkel" };
    return { status: "richtig" };
  }
  if (d <= tol) {
    if (parsed.decimals < MIN_DECIMALS) return { status: "zu-grob" };
    return { status: "richtig", note: "gerundet" };
  }

  for (const mistake of field.mistakes) {
    const wrong = factValue(spec, mistake.value);
    if (gap(field, typed, wrong) <= Math.max(tol, EXACT)) {
      return { status: "bekannter-fehler", feedback: mistake.feedback };
    }
  }
  return { status: "falsch" };
}

export function checkExercise(spec: LessonSpec, exercise: Exercise, inputs: Record<string, string>): ExerciseVerdict {
  const fields: Record<string, FieldVerdict> = {};
  const mistakes: string[] = [];
  for (const field of exercise.fields) {
    const verdict = checkField(spec, field, inputs[field.id] ?? "");
    fields[field.id] = verdict;
    if (verdict.status === "bekannter-fehler") {
      const m = field.mistakes.find((x) => x.feedback === verdict.feedback);
      if (m) mistakes.push(m.value);
    }
  }
  const correct = exercise.fields.every((f) => fields[f.id]?.status === "richtig");
  return { fields, correct, mistakes };
}

/** The short German message for a verdict without its own feedback text. */
export function verdictMessage(v: FieldVerdict, field: ExerciseField): string {
  switch (v.status) {
    case "leer":
      return "Hier fehlt noch eine Antwort.";
    case "unlesbar":
      return field.kind === "angle"
        ? "Das kann ich nicht lesen. Schreib eine Zahl in Grad, z. B. 90, oder mit π, z. B. π/2."
        : "Das kann ich nicht lesen. Schreib eine Zahl, z. B. 1,414 oder √2.";
    case "richtig":
      if (v.note === "gerundet") return "Richtig, gut gerundet.";
      if (v.note === "anderer-winkel") return "Richtig. Das ist derselbe Winkel, nur eine andere Umdrehung.";
      return "Richtig.";
    case "zu-grob":
      return "Fast. Runde auf mindestens zwei Nachkommastellen oder schreib den genauen Wert.";
    case "bekannter-fehler":
      return v.feedback;
    case "falsch":
      return "Noch nicht richtig. Rechne den Schritt noch einmal nach.";
  }
}
