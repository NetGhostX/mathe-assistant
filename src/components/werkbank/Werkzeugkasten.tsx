"use client";

import { useEffect, useRef } from "react";

import { AbilityRing } from "@/components/ui/AbilityRing";
import { CrossIcon, LockIcon } from "@/components/ui/icons";
import { statusLine, type LessonState } from "@/lib/progress/status";
import type { Chapter, Course } from "@/lib/spec/schema";

export function Werkzeugkasten({
  chapter,
  course,
  states,
  currentId,
}: {
  chapter: Chapter;
  course: Course;
  states: LessonState[];
  currentId: string;
}) {
  const provenInChapter = states.reduce((s, l) => s + l.proven, 0);
  const totalInChapter = states.length * 4;

  return (
    <div className="flex min-h-full flex-col gap-8 p-6">
      <div>
        <p className="eyebrow">Kapitel {chapter.id} · Werkzeugkasten</p>
        <h2 className="mt-2 text-h4">{chapter.title}</h2>
        <p className="mt-1 text-caption text-ink-muted">{chapter.intro}</p>
      </div>

      <ol className="relative flex flex-col">
        {states.map((s, i) => {
          const current = s.id === currentId;
          const locked = s.status === "gesperrt";
          return (
            <li key={s.id} className="relative">
              {i < states.length - 1 && (
                <span aria-hidden="true" className="absolute left-[19px] top-[34px] h-[calc(100%-22px)] w-px bg-line" />
              )}
              <div
                aria-current={current ? "page" : undefined}
                aria-label={`${s.id} ${s.title}, ${statusLine(s)}`}
                className={`relative flex items-start gap-3 rounded-lg px-3 py-2.5 ${current ? "bg-surface-raised shadow-[var(--elev-1)]" : ""}`}
              >
                <span className="mt-0.5 grid size-4 place-items-center">
                  <AbilityRing abilities={s.abilities} status={s.status} />
                </span>
                <span className="min-w-0 flex-1" aria-hidden="true">
                  <span className={`block text-ui ${locked ? "text-ink-muted" : "text-ink"} ${current ? "font-semibold" : ""}`}>
                    <span className="font-mono text-[12px] text-ink-muted">{s.id}</span> {s.title}
                  </span>
                  <span className="mt-0.5 block text-caption text-ink-muted">{statusLine(s)}</span>
                </span>
                {locked && <LockIcon className="mt-0.5 shrink-0 text-ink-muted" aria-hidden="true" />}
              </div>
            </li>
          );
        })}
      </ol>

      <section aria-labelledby="faellig-title" className="rounded-xl border border-line-subtle bg-surface p-4">
        <div className="flex items-baseline justify-between">
          <h3 id="faellig-title" className="eyebrow">
            Heute fällig
          </h3>
          <span className="font-mono text-mono-metric tabular text-ink-muted">0</span>
        </div>
        <p className="mt-2 text-caption text-ink-secondary">Nichts fällig. Wiederholungen gibt es, sobald du Werkzeuge nachgewiesen hast.</p>
      </section>

      <section aria-labelledby="kapitel-title">
        <h3 id="kapitel-title" className="eyebrow">
          Alle Kapitel
        </h3>
        <ol className="mt-3 flex flex-col">
          {course.chapters.map((c) => {
            const isCurrent = c.id === chapter.id;
            const ratio = isCurrent ? provenInChapter / totalInChapter : 0;
            return (
              <li key={c.id} className="grid grid-cols-[22px_1fr_56px_44px] items-center gap-2 py-1.5 text-caption">
                <span className="font-mono text-ink-muted">{c.id}</span>
                <span className={isCurrent ? "font-semibold text-ink" : "text-ink-secondary"}>{c.title}</span>
                <span aria-hidden="true" className="h-0.5 rounded-full bg-line">
                  <span className="block h-full rounded-full bg-ink" style={{ width: `${ratio * 100}%` }} />
                </span>
                <span className="text-right font-mono tabular text-ink-muted">
                  {isCurrent ? (
                    <>
                      <span className="sr-only">{`${provenInChapter} von ${totalInChapter} Fähigkeiten nachgewiesen`}</span>
                      <span aria-hidden="true">
                        {provenInChapter}/{totalInChapter}
                      </span>
                    </>
                  ) : (
                    <span title="Noch nicht angelegt">
                      <span aria-hidden="true">—</span>
                      <span className="sr-only">noch nicht angelegt</span>
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

/** Below 1400px the Werkzeugkasten opens from the top bar. */
export function WerkzeugkastenDrawer({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-label="Werkzeugkasten"
      className="m-0 h-dvh max-h-none w-full max-w-none bg-surface text-ink backdrop:bg-overlay sm:w-[360px] sm:border-r sm:border-line-subtle"
    >
      <div className="flex justify-end p-3 pb-0">
        <button type="button" className="btn btn-secondary px-2.5" onClick={onClose} aria-label="Werkzeugkasten schließen">
          <CrossIcon />
        </button>
      </div>
      {children}
    </dialog>
  );
}
