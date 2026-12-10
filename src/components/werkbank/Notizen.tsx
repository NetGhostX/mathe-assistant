"use client";

import { useState } from "react";

import { RichText } from "@/components/math/RichText";
import { Tex } from "@/components/math/Tex";
import { ArrowRightIcon, CrossIcon } from "@/components/ui/icons";
import type { LessonSpec } from "@/lib/spec/schema";
import { resolveTex } from "@/lib/spec/text";

export function Notizen({ spec }: { spec: LessonSpec }) {
  const { notes } = spec;
  const [shown, setShown] = useState(1);
  const total = notes.steps.length;

  return (
    <section aria-labelledby="notizen-title" className="wb-notes scroll-col border-line-subtle p-4 [container-type:inline-size] sm:p-6 lg:border-l lg:p-8">
      <div className="flex items-baseline justify-between gap-4">
        <p className="eyebrow" id="notizen-title">
          [A] Notizen
        </p>
        <p className="text-caption text-ink-muted">{notes.kicker}</p>
      </div>

      <h2 className="mt-8 text-h3">
        {notes.headline[0]}
        <span className="block text-ink-muted">{notes.headline[1]}</span>
      </h2>
      <p className="mt-4 max-w-[68ch] text-ui font-normal leading-[1.6] text-ink-secondary">
        <RichText spec={spec} source={notes.intro} />
      </p>

      <dl className="formula-strip mt-8 grid border-y border-line-subtle">
        {notes.formulas.map((f) => (
          <div key={f.label} className="formula-cell py-4">
            <dt className="eyebrow">{f.label}</dt>
            <dd className="mt-2 whitespace-nowrap text-[18px] text-ink">
              <Tex tex={resolveTex(spec, f.tex)} />
            </dd>
          </div>
        ))}
      </dl>

      <div className="notes-pair mt-8 grid gap-10">
        <section aria-labelledby="rechenweg-title">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 id="rechenweg-title" className="eyebrow">
              Rechenweg · Schritt {shown} / {total}
            </h3>
            <div className="flex gap-2">
              <button type="button" className="btn btn-secondary" onClick={() => setShown(1)} disabled={shown === 1}>
                Von vorn
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShown((s) => Math.min(total, s + 1))}
                disabled={shown === total}
              >
                Nächster Schritt <ArrowRightIcon />
              </button>
            </div>
          </div>
          <ol className="mt-4" aria-live="polite">
            {notes.steps.map((step, i) => {
              const visible = i < shown;
              return (
                <li key={step.title} className="grid grid-cols-[28px_1fr] gap-2 border-b border-line-subtle py-3">
                  <span className="font-mono text-caption text-ink-muted tabular">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <div className="text-ui text-ink-secondary">
                      {step.title}
                      {!visible && <span className="italic text-ink-muted"> · verdeckt</span>}
                    </div>
                    {visible && (
                      <div className="mt-1 text-[17px] text-ink [animation:step-in_var(--duration-reveal)_var(--ease-out-expo)]">
                        <Tex tex={resolveTex(spec, step.tex)} />
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        <section aria-labelledby="signale-title">
          <h3 id="signale-title" className="eyebrow">
            Woran du erkennst, dass du es brauchst
          </h3>
          <ol className="mt-4">
            {notes.signals.map((s, i) => (
              <li key={i} className="grid grid-cols-[28px_1fr] gap-2 border-b border-line-subtle py-3">
                <span className="font-mono text-caption text-ink-muted tabular">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <div className="text-ui text-ink">
                    <RichText spec={spec} source={s.signal} />
                  </div>
                  <div className="mt-0.5 text-caption text-ink-muted">
                    → <RichText spec={spec} source={s.tool} />
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section aria-labelledby="fehler-title" className="mt-10">
        <h3 id="fehler-title" className="eyebrow !text-editorial-red">
          Typische Fehler
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {notes.mistakes.map((m) => (
            <article key={m.title} className="rounded-xl border border-line-subtle bg-surface p-5">
              <h4 className="text-ui font-semibold text-ink">{m.title}</h4>
              <p className="mt-1 text-caption text-ink-muted">
                <RichText spec={spec} source={m.example} />
              </p>
              <div className="mt-2 flex items-center gap-2 text-[16px] text-ink">
                <Tex tex={resolveTex(spec, m.tex)} />
                <CrossIcon className="shrink-0 text-danger" />
                <span className="sr-only">falsch</span>
              </div>
              <p className="mt-3 text-caption text-ink-secondary">
                <RichText spec={spec} source={m.text} />
              </p>
            </article>
          ))}
        </div>
      </section>
    </section>
  );
}
