import { describe, expect, it } from "vitest";

import { checkExercise, checkField } from "@/lib/answers/check";
import { parseAnswer } from "@/lib/answers/parse";
import { getLessonBySlug } from "@/lib/spec/load";

const found = getLessonBySlug("3-3");
if (!found) throw new Error("Lektion 3.3 fehlt");
const { spec } = found;
const exercise = spec.exercises[0]!;
const absField = exercise.fields.find((f) => f.id === "abs")!;
const argField = exercise.fields.find((f) => f.id === "arg")!;

describe("parseAnswer", () => {
  it.each([
    ["\\sqrt{2}", Math.SQRT2],
    ["\\sqrt2", Math.SQRT2],
    ["√2", Math.SQRT2],
    ["sqrt(2)", Math.SQRT2],
    ["1{,}414", 1.414],
    ["1,414", 1.414],
    ["1.414", 1.414],
    ["\\frac{3\\pi}{4}", (3 * Math.PI) / 4],
    ["\\frac34\\pi", (3 * Math.PI) / 4],
    ["3\\pi/4", (3 * Math.PI) / 4],
    ["3π/4", (3 * Math.PI) / 4],
    ["135^{\\circ}", (3 * Math.PI) / 4],
    ["135°", (3 * Math.PI) / 4],
    ["−45", -45],
    ["2\\sqrt{2}", 2 * Math.SQRT2],
    ["\\left(-1\\right)^2+1^2", 2],
  ])("reads %s", (src, value) => {
    expect(parseAnswer(src).value).toBeCloseTo(value, 10);
  });

  it("refuses letters", () => {
    expect(() => parseAnswer("x+1")).toThrow();
  });
});

describe("Betrag of z = −1 + i", () => {
  it.each(["\\sqrt{2}", "√2", "1,414", "1.414", "1{,}414", "1,41", "\\frac{2}{\\sqrt{2}}"])("accepts %s", (input) => {
    expect(checkField(spec, absField, input).status).toBe("richtig");
  });

  it("calls 1,4 too rough instead of wrong", () => {
    expect(checkField(spec, absField, "1,4").status).toBe("zu-grob");
  });

  it("explains 0 as squaring the i", () => {
    const v = checkField(spec, absField, "0");
    expect(v.status).toBe("bekannter-fehler");
    expect(v.status === "bekannter-fehler" && v.feedback).toContain("$i$ mit quadriert");
  });

  it("explains 2 as the missing root", () => {
    const v = checkField(spec, absField, "2");
    expect(v.status).toBe("bekannter-fehler");
    expect(v.status === "bekannter-fehler" && v.feedback).toContain("Wurzel");
  });

  it("marks other numbers as wrong without giving the answer", () => {
    expect(checkField(spec, absField, "1,5").status).toBe("falsch");
    expect(checkField(spec, absField, "\\sqrt{3}").status).toBe("falsch");
  });

  it("handles empty and unreadable input", () => {
    expect(checkField(spec, absField, "").status).toBe("leer");
    expect(checkField(spec, absField, "\\placeholder{}").status).toBe("leer");
    expect(checkField(spec, absField, "abc").status).toBe("unlesbar");
  });
});

describe("Argument of z = −1 + i", () => {
  it.each(["135", "135°", "135^{\\circ}", "\\frac{3\\pi}{4}", "3π/4", "135,00"])("accepts %s", (input) => {
    expect(checkField(spec, argField, input).status).toBe("richtig");
  });

  it("accepts −225° as the same angle and says so", () => {
    expect(checkField(spec, argField, "-225")).toEqual({ status: "richtig", note: "anderer-winkel" });
  });

  it("explains −45° as the arctan mistake", () => {
    for (const input of ["-45", "−45°", "-\\frac{\\pi}{4}", "315"]) {
      const v = checkField(spec, argField, input);
      expect(v.status).toBe("bekannter-fehler");
      expect(v.status === "bekannter-fehler" && v.feedback).toContain("2. Quadranten");
    }
  });

  it("marks 45° as wrong", () => {
    expect(checkField(spec, argField, "45").status).toBe("falsch");
  });

  it("does not take 1000° as 135° (only whole turns count)", () => {
    expect(checkField(spec, argField, "1000").status).toBe("falsch");
  });
});

describe("checkExercise", () => {
  it("is correct only when both fields are right", () => {
    expect(checkExercise(spec, exercise, { abs: "\\sqrt{2}", arg: "135" }).correct).toBe(true);
    expect(checkExercise(spec, exercise, { abs: "1,414", arg: "\\frac{3\\pi}{4}" }).correct).toBe(true);
    const wrong = checkExercise(spec, exercise, { abs: "\\sqrt{2}", arg: "-45" });
    expect(wrong.correct).toBe(false);
    expect(wrong.mistakes).toEqual(["ex.arctan_deg"]);
  });
});
