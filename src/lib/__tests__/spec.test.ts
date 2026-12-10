import { describe, expect, it } from "vitest";

import lesson33 from "@content/lessons/3-3-betrag-und-argument.json";
import { factValue } from "@/lib/answers/check";
import { parseAnswer } from "@/lib/answers/parse";
import { getChapter, getLessonBySlug } from "@/lib/spec/load";
import { lessonSpecSchema } from "@/lib/spec/schema";
import { resolveText, segments } from "@/lib/spec/text";
import { captionAt, chapterAt, formatClock, timedChapters } from "@/lib/spec/video";

const found = getLessonBySlug("3-3");
if (!found) throw new Error("Lektion 3.3 fehlt");
const { spec } = found;

describe("lesson spec 3.3", () => {
  it("passes the schema", () => {
    expect(lessonSpecSchema.safeParse(lesson33).success).toBe(true);
  });

  it("has the five chapters of the milestone, adding up to 6:12", () => {
    const chapters = timedChapters(spec);
    expect(chapters.map((c) => c.title)).toEqual([
      "Die Frage",
      "Die komplexe Ebene",
      "Betrag und Richtung",
      "Wann du es einsetzt",
      "Rechenbeispiel",
    ]);
    expect(chapters.map((c) => formatClock(c.start))).toEqual(["0:00", "0:48", "2:10", "3:40", "5:12"]);
    expect(chapters.reduce((s, c) => s + c.seconds, 0)).toBe(spec.video.totalSeconds);
    expect(formatClock(spec.video.totalSeconds)).toBe("6:12");
  });

  it("rejects chapters that do not add up to the total", () => {
    const broken = structuredClone(lesson33);
    broken.video.totalSeconds = 400;
    expect(lessonSpecSchema.safeParse(broken).success).toBe(false);
  });

  it("finds the chapter and caption for a time", () => {
    const chapters = timedChapters(spec);
    expect(chapterAt(chapters, 0).id).toBe("frage");
    expect(chapterAt(chapters, 47.9).id).toBe("frage");
    expect(chapterAt(chapters, 48).id).toBe("ebene");
    expect(chapterAt(chapters, 372).id).toBe("beispiel");
    expect(resolveText(spec, captionAt(chapterAt(chapters, 0), 0))).toBe("Wie weit ist 3 + 4i vom Ursprung entfernt?");
  });

  it("resolves every placeholder in every string", () => {
    const strings: string[] = [];
    const walk = (node: unknown): void => {
      if (typeof node === "string") strings.push(node);
      else if (Array.isArray(node)) node.forEach(walk);
      else if (node && typeof node === "object") {
        for (const [k, v] of Object.entries(node)) if (k !== "facts") walk(v);
      }
    };
    walk(spec);
    for (const s of strings) expect(() => segments(spec, s)).not.toThrow();
  });

  it("writes text values with a true minus sign and decimal comma", () => {
    expect(resolveText(spec, "{{ex.arctan_deg}}")).toBe("−45°");
    expect(resolveText(spec, "{{main.arg_deg}}")).toBe("53,13");
  });

  it("keeps exact and rounded facts consistent (TeX read back by the answer parser)", () => {
    expect(factValue(spec, "ex.abs")).toBeCloseTo(Math.SQRT2, 12);
    expect(parseAnswer(spec.facts["ex.abs_approx"] && "approx" in spec.facts["ex.abs_approx"] ? spec.facts["ex.abs_approx"].approx : "").value).toBeCloseTo(
      Math.SQRT2,
      3,
    );
    expect(factValue(spec, "ex.arg_deg")).toBeCloseTo((3 * Math.PI) / 4, 12);
    expect(factValue(spec, "ex.arg_rad")).toBeCloseTo((3 * Math.PI) / 4, 12);
    expect(factValue(spec, "main.abs")).toBe(5);
  });

  it("matches the chapter list: 3.3 needs 3.2", () => {
    const chapter = getChapter("03");
    expect(chapter?.lessons.find((l) => l.id === "3.3")?.requires).toEqual(spec.requires);
  });
});

describe("every TeX string of the spec renders with KaTeX", () => {
  it("has no KaTeX errors", async () => {
    const katex = (await import("katex")).default;
    const { resolveTex } = await import("@/lib/spec/text");
    const tex: string[] = [];
    const walk = (node: unknown, key = ""): void => {
      if (typeof node === "string") {
        if (key === "tex") tex.push(resolveTex(spec, node));
        for (const m of node.matchAll(/\$([^$]+)\$/g)) tex.push(resolveTex(spec, m[1] ?? ""));
      } else if (Array.isArray(node)) node.forEach((n) => walk(n, key));
      else if (node && typeof node === "object") {
        for (const [k, v] of Object.entries(node)) if (k !== "facts") walk(v, k);
      }
    };
    walk(spec);
    expect(tex.length).toBeGreaterThan(30);
    for (const t of tex) expect(() => katex.renderToString(t, { throwOnError: true, strict: "error" }), t).not.toThrow();
  });
});
