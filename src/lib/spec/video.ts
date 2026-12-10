import type { LessonSpec, VideoChapter } from "./schema";

export interface TimedChapter extends VideoChapter {
  index: number;
  start: number;
  end: number;
}

/** Chapter start and end times, derived from the chapter lengths in the spec. */
export function timedChapters(spec: LessonSpec): TimedChapter[] {
  let t = 0;
  return spec.video.chapters.map((c, index) => {
    const start = t;
    t += c.seconds;
    return { ...c, index, start, end: t };
  });
}

/** The chapter playing at time t (seconds). The very end belongs to the last chapter. */
export function chapterAt(chapters: TimedChapter[], t: number): TimedChapter {
  const found = chapters.find((c) => t >= c.start && t < c.end);
  const last = chapters[chapters.length - 1];
  if (!last) throw new Error("Lektion ohne Kapitel");
  return found ?? last;
}

/** The caption line showing at time t inside its chapter. */
export function captionAt(chapter: TimedChapter, t: number): string {
  const local = t - chapter.start;
  let text = chapter.narration[0]?.text ?? "";
  for (const line of chapter.narration) {
    if (line.at <= local) text = line.text;
  }
  return text;
}

/** 372 → "6:12" */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
