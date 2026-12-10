import chapter03 from "@content/chapters/03-komplexe-zahlen.json";
import courseJson from "@content/course.json";
import lesson33 from "@content/lessons/3-3-betrag-und-argument.json";

import { chapterSchema, courseSchema, lessonSpecSchema, type Chapter, type LessonSpec } from "./schema";

/** Parsed once at import time: a broken spec fails loudly instead of rendering wrong maths. */
export const course = courseSchema.parse(courseJson);

const chapters: Record<string, Chapter> = {
  "03": chapterSchema.parse(chapter03),
};

const lessons: Record<string, LessonSpec> = {
  "3-3-betrag-und-argument": lessonSpecSchema.parse(lesson33),
};

export function getChapter(id: string): Chapter | undefined {
  return chapters[id];
}

/** URL slug of a lesson, e.g. "3.3" → "3-3". */
export function lessonSlug(id: string): string {
  return id.replace(".", "-");
}

/** Look up a lesson spec by its URL slug ("3-3"). */
export function getLessonBySlug(slug: string): { spec: LessonSpec; chapter: Chapter } | undefined {
  for (const chapter of Object.values(chapters)) {
    const entry = chapter.lessons.find((l) => lessonSlug(l.id) === slug);
    if (entry?.spec) {
      const spec = lessons[entry.spec];
      if (spec) return { spec, chapter };
    }
  }
  return undefined;
}

export function allLessonSlugs(): string[] {
  return Object.values(chapters).flatMap((c) => c.lessons.filter((l) => l.spec).map((l) => lessonSlug(l.id)));
}
