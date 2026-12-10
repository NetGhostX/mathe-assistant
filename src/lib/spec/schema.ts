import { z } from "zod";

/** The four abilities, in ring order (clockwise from 12 o'clock). */
export const ABILITIES = ["verstehen", "anwenden", "auswaehlen", "pruefen"] as const;
export type Ability = (typeof ABILITIES)[number];

export const ABILITY_LABEL: Record<Ability, string> = {
  verstehen: "Verstehen",
  anwenden: "Anwenden",
  auswaehlen: "Auswählen",
  pruefen: "Prüfen",
};

const lessonId = z.string().regex(/^\d+\.\d+$/, "Lektions-ID wie 3.3");
const factKey = z.string().regex(/^[\w.]+$/);

const exactFact = z.object({
  expr: z.string(),
  exact: z.string(),
  tex: z.string(),
  text: z.string(),
});

const approxFact = z.object({
  expr: z.string(),
  approx: z.string().regex(/^-?\d+,\d+$/, "Näherung mit Dezimalkomma, z. B. 53,13"),
});

export const factSchema = z.union([exactFact, approxFact]);
export type Fact = z.infer<typeof factSchema>;

const captionLine = z.object({
  at: z.number().int().nonnegative(),
  text: z.string().min(1),
});

export const SCENES = ["frage", "ebene", "betrag", "signale", "beispiel"] as const;
export type SceneId = (typeof SCENES)[number];

const videoChapter = z.object({
  id: z.string(),
  title: z.string(),
  seconds: z.number().int().positive(),
  scene: z.enum(SCENES),
  /** Big line shown in the scene. */
  headline: z.string(),
  /** Maths shown on the scene's board from second `at` of the chapter. */
  board: z.array(z.object({ at: z.number().int().nonnegative(), tex: z.string(), wrong: z.boolean().optional() })),
  narration: z.array(captionLine).min(1),
});

const point = z.object({ a: z.number().int(), b: z.number().int() });

const mistake = z.object({
  value: factKey,
  feedback: z.string(),
});

const field = z.object({
  id: z.string(),
  label: z.string(),
  placeholder: z.string(),
  kind: z.enum(["number", "angle"]),
  answer: factKey,
  mistakes: z.array(mistake),
});

const exercise = z.object({
  id: z.string(),
  ability: z.enum(ABILITIES),
  level: z.number().int().min(1).max(3),
  z: point,
  prompt: z.string(),
  fields: z.array(field).min(1),
});

export const lessonSpecSchema = z
  .object({
    id: lessonId,
    chapter: z.string(),
    title: z.string(),
    subtitle: z.string(),
    requires: z.array(lessonId),
    abilities: z.object({
      verstehen: z.string(),
      anwenden: z.string(),
      auswaehlen: z.string(),
      pruefen: z.string(),
    }),
    facts: z.record(factKey, factSchema),
    video: z.object({
      totalSeconds: z.number().int().positive(),
      chapters: z.array(videoChapter).min(1),
    }),
    notes: z.object({
      kicker: z.string(),
      headline: z.tuple([z.string(), z.string()]),
      intro: z.string(),
      formulas: z.array(
        z.object({
          label: z.string(),
          tex: z.string(),
          sympy: z.string().optional(),
          checks: factKey.optional(),
        }),
      ),
      steps: z.array(z.object({ title: z.string(), tex: z.string() })).min(1),
      signals: z.array(z.object({ signal: z.string(), tool: z.string() })),
      mistakes: z.array(
        z.object({ title: z.string(), example: z.string(), tex: z.string(), text: z.string() }),
      ),
    }),
    lab: z.object({
      range: z.number().int().positive(),
      start: point,
      presets: z.array(point),
    }),
    exercises: z.array(exercise),
  })
  .superRefine((spec, ctx) => {
    const sum = spec.video.chapters.reduce((s, c) => s + c.seconds, 0);
    if (sum !== spec.video.totalSeconds) {
      ctx.addIssue({
        code: "custom",
        path: ["video", "totalSeconds"],
        message: `Kapitel ergeben ${sum} s, nicht ${spec.video.totalSeconds} s`,
      });
    }
  });

export type LessonSpec = z.infer<typeof lessonSpecSchema>;
export type VideoChapter = LessonSpec["video"]["chapters"][number];
export type Exercise = LessonSpec["exercises"][number];
export type ExerciseField = Exercise["fields"][number];
export type LabPoint = z.infer<typeof point>;

export const chapterSchema = z.object({
  id: z.string(),
  title: z.string(),
  intro: z.string(),
  lessons: z
    .array(
      z.object({
        id: lessonId,
        title: z.string(),
        requires: z.array(lessonId),
        spec: z.string().optional(),
      }),
    )
    .min(1),
});
export type Chapter = z.infer<typeof chapterSchema>;
export type ChapterLesson = Chapter["lessons"][number];

export const courseSchema = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string(),
  chapters: z.array(z.object({ id: z.string(), title: z.string(), file: z.string().optional() })),
});
export type Course = z.infer<typeof courseSchema>;
