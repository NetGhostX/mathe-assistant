"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { AbilityRing } from "@/components/ui/AbilityRing";
import { CheckIcon, LockIcon, PauseIcon, PlayIcon } from "@/components/ui/icons";
import { STATUS_WORD, type LessonState } from "@/lib/progress/status";
import type { ChapterLesson, LessonSpec } from "@/lib/spec/schema";
import { resolveText } from "@/lib/spec/text";
import { captionAt, chapterAt, formatClock, timedChapters } from "@/lib/spec/video";

import { SceneCanvas } from "./SceneCanvas";

export function Stage({
  spec,
  states,
  opens,
  locked,
}: {
  spec: LessonSpec;
  states: LessonState[];
  opens: ChapterLesson[];
  locked: boolean;
}) {
  const chapters = useMemo(() => timedChapters(spec), [spec]);
  const total = spec.video.totalSeconds;
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [captions, setCaptions] = useState(true);
  const frame = useRef<number | null>(null);
  const last = useRef<number | null>(null);

  // the playhead: real time while playing, stops at the end
  useEffect(() => {
    if (!playing) return;
    const tick = (now: number) => {
      const prev = last.current ?? now;
      last.current = now;
      setTime((t) => {
        const next = Math.min(total, t + (now - prev) / 1000);
        if (next >= total) setPlaying(false);
        return next;
      });
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      last.current = null;
    };
  }, [playing, total]);

  const current = chapterAt(chapters, time);
  const local = time - current.start;
  const togglePlay = useCallback(() => {
    setPlaying((p) => {
      if (!p && time >= total) setTime(0);
      return !p;
    });
  }, [time, total]);

  const jump = (index: number) => {
    const c = chapters[index];
    if (c) setTime(c.start);
  };

  const timelineRef = useRef<HTMLDivElement>(null);
  const onTimelineKey = (e: React.KeyboardEvent, index: number) => {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = Math.min(chapters.length - 1, Math.max(0, index + dir));
    const buttons = timelineRef.current?.querySelectorAll<HTMLButtonElement>("button[data-chapter]");
    buttons?.[next]?.focus();
  };

  const requires = spec.requires.map((id) => states.find((s) => s.id === id)).filter((s): s is LessonState => Boolean(s));

  return (
    <section aria-labelledby="lesson-title" className="scroll-col flex min-w-0 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <div className="min-w-0 flex-1 basis-[22rem]">
          <p className="eyebrow !text-editorial-red">
            Lektion {spec.id} · Werkzeug
          </p>
          <h1 id="lesson-title" className="mt-3 text-[40px] font-semibold leading-[1.02] tracking-[-0.035em] sm:text-h2 3xl:text-h1">
            {spec.title}.<span className="block text-ink-muted">{spec.subtitle}</span>
          </h1>
          <div className="mt-5 flex flex-wrap gap-2">
            {requires.length > 0 && (
              <span className="chip">
                <span className="text-ink-muted">Braucht</span>
                {requires.map((r) => (
                  <span key={r.id} className="inline-flex items-center gap-1.5 text-ink">
                    <AbilityRing abilities={r.abilities} status={r.status} />
                    {r.id} {r.title}
                    <span className="sr-only">, {STATUS_WORD[r.status]}</span>
                    {r.status === "nachgewiesen" || r.status === "gemeistert" ? (
                      <CheckIcon size={14} className="text-success" />
                    ) : (
                      <LockIcon size={14} className="text-ink-muted" />
                    )}
                  </span>
                ))}
              </span>
            )}
            {opens.length > 0 && (
              <span className="chip">
                <span className="text-ink-muted">Öffnet</span>
                <span className="text-ink">{opens.map((o) => `${o.id} ${o.title}`).join(" · ")}</span>
              </span>
            )}
          </div>
        </div>
        <dl className="flex gap-8">
          <div>
            <dt className="eyebrow">Dauer</dt>
            <dd className="mt-1 text-metric tabular">{formatClock(total)}</dd>
          </div>
          <div>
            <dt className="eyebrow">Teil</dt>
            <dd className="mt-1 text-metric tabular">
              {current.index + 1}
              <span className="text-[0.45em] text-ink-muted"> / {chapters.length}</span>
            </dd>
          </div>
        </dl>
      </header>

      {locked && (
        <p className="rounded-lg bg-warning-soft px-4 py-3 text-ui text-warning" role="status">
          Diese Lektion ist noch gesperrt. Du kannst sie ansehen, aber erst nachweisen, wenn ihre Voraussetzungen nachgewiesen sind.
        </p>
      )}

      <figure className="relative w-full shrink-0 overflow-hidden rounded-2xl border border-line-subtle bg-surface-sunken [container-type:inline-size]" aria-label="Erklärvideo (Platzhalter)">
        <div className="relative aspect-video w-full">
          <SceneCanvas spec={spec} chapter={current} local={local} />
          <div className="absolute inset-x-[2.4%] top-[3.5%] flex items-center justify-between gap-4">
            <span className="eyebrow truncate">
              [{String(current.index + 1).padStart(2, "0")}] {current.title}
            </span>
            <span className="flex items-center gap-2">
              <span className="chip !min-h-0 !py-0.5 hidden text-caption sm:inline-flex">Platzhalter · Video folgt</span>
              <button
                type="button"
                className="chip !min-h-0 !py-0.5 font-mono text-caption"
                aria-pressed={captions}
                aria-label="Untertitel"
                onClick={() => setCaptions((c) => !c)}
              >
                DE · UT
              </button>
            </span>
          </div>
          {captions && (
            <figcaption
              className="absolute bottom-[4%] left-[2.4%] max-w-[70%] rounded-lg bg-surface-raised/95 px-[1.2cqw] py-[0.7cqw] text-ink shadow-[var(--elev-1)]"
              style={{ fontSize: "max(11px, 1.05cqw)" }}
              aria-live="polite"
            >
              {resolveText(spec, captionAt(current, time))}
            </figcaption>
          )}
        </div>
      </figure>

      <div className="flex items-center gap-4 sm:gap-6">
        <button
          type="button"
          onClick={togglePlay}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-on-accent transition-transform duration-100 active:scale-95"
          style={{ outlineColor: "var(--focus)" }}
          aria-label={playing ? "Pause" : "Abspielen"}
        >
          {playing ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
        </button>
        <div className="shrink-0">
          <div className="eyebrow">Zeit</div>
          <div className="font-mono text-mono-metric tabular">
            {formatClock(time)} <span className="text-ink-muted">/ {formatClock(total)}</span>
          </div>
        </div>
        <div ref={timelineRef} role="group" aria-label="Kapitel" className="flex min-w-0 flex-1 gap-1.5 [container-name:timeline] [container-type:inline-size]">
          {chapters.map((c) => {
            const done = time >= c.end;
            const isCurrent = c.index === current.index;
            const fill = done ? 1 : isCurrent ? (time - c.start) / c.seconds : 0;
            return (
              <button
                key={c.id}
                type="button"
                data-chapter={c.index}
                onClick={() => jump(c.index)}
                onKeyDown={(e) => onTimelineKey(e, c.index)}
                tabIndex={isCurrent ? 0 : -1}
                aria-current={isCurrent ? "step" : undefined}
                aria-label={`Kapitel ${c.index + 1} von ${chapters.length}: ${c.title}, ab ${formatClock(c.start)}`}
                className="group flex min-h-11 min-w-0 flex-col justify-end gap-1.5 rounded-sm text-left"
                style={{ flexGrow: c.seconds, flexBasis: 0 }}
              >
                <span className="flex items-baseline justify-between gap-2 text-ui">
                  <span className={`truncate ${isCurrent ? "font-semibold text-ink" : "text-ink-secondary group-hover:text-ink"}`}>
                    <span className="tl-title">{c.title}</span>
                    <span className="tl-number hidden font-mono">{c.index + 1}</span>
                  </span>
                  <span className="tl-time shrink-0 font-mono text-[12px] tabular text-ink-muted">{formatClock(c.start)}</span>
                </span>
                <span className="block h-0.5 w-full overflow-hidden rounded-full bg-line">
                  <span className="block h-full bg-ink" style={{ width: `${fill * 100}%` }} />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
