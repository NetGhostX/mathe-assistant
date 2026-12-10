"use client";

import { useState } from "react";

import { MathField } from "@/components/math/MathField";
import { RichText } from "@/components/math/RichText";
import { AlertIcon, CheckIcon } from "@/components/ui/icons";
import { checkExercise, verdictMessage, type ExerciseVerdict } from "@/lib/answers/check";
import type { AbilityMap } from "@/lib/progress/status";
import type { Attempt } from "@/lib/progress/types";
import type { LessonSpec } from "@/lib/spec/schema";

/** The self-check. A correct answer without help proves "Anwenden" (rule in config/mastery.ts). */
export function PruefeDich({
  spec,
  abilities,
  onAttempt,
  locked,
}: {
  spec: LessonSpec;
  abilities: AbilityMap;
  onAttempt: (a: Attempt) => void;
  locked: boolean;
}) {
  const exercise = spec.exercises.find((e) => e.ability === "anwenden");
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [verdict, setVerdict] = useState<ExerciseVerdict | null>(null);
  const [justProved, setJustProved] = useState(false);
  if (!exercise) return null;
  const proven = abilities[exercise.ability] === "nachgewiesen";

  const submit = () => {
    if (locked) return;
    const v = checkExercise(spec, exercise, inputs);
    setVerdict(v);
    const anyAnswer = exercise.fields.some((f) => v.fields[f.id]?.status !== "leer");
    if (!anyAnswer) return;
    onAttempt({
      id: crypto.randomUUID(),
      lessonId: spec.id,
      exerciseId: exercise.id,
      ability: exercise.ability,
      at: new Date().toISOString(),
      answers: inputs,
      correct: v.correct,
      hintsUsed: 0,
      solutionOpened: false,
      mistakes: v.mistakes,
    });
    if (v.correct && !proven) setJustProved(true);
  };

  const again = () => {
    setInputs({});
    setVerdict(null);
    setJustProved(false);
  };

  return (
    <section aria-labelledby="pruefe-title" className="invert-theme rounded-2xl bg-canvas p-6 text-ink">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="pruefe-title" className="eyebrow">
          Prüfe dich · ohne Hilfe
        </h3>
        <p className="text-caption text-ink-muted">zählt für „Anwenden“</p>
      </div>
      <p className="mt-4 text-h4 font-semibold">
        <RichText spec={spec} source={exercise.prompt} />
      </p>

      <form
        className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        noValidate
      >
        {exercise.fields.map((field) => {
          const fv = verdict?.fields[field.id];
          const wrong = fv && fv.status !== "richtig";
          const right = fv?.status === "richtig";
          const inputId = `pd-${exercise.id.replaceAll(".", "-")}-${field.id}`;
          const msgId = `${inputId}-msg`;
          return (
            <div key={field.id} className="flex flex-col gap-2">
              <label htmlFor={inputId} className="text-ui text-ink-secondary">
                {field.label}
              </label>
              <div className="relative" data-correct={right ? "true" : undefined}>
                <MathField
                  id={inputId}
                  label={field.label}
                  placeholder={field.placeholder}
                  value={inputs[field.id] ?? ""}
                  onChange={(latex) => setInputs((s) => ({ ...s, [field.id]: latex }))}
                  onSubmit={submit}
                  invalid={wrong}
                  describedBy={fv ? msgId : undefined}
                  disabled={locked}
                />
                {right && <CheckIcon className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-success" />}
                {wrong && <AlertIcon className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-danger" />}
              </div>
              {fv && (
                <div
                  id={msgId}
                  aria-live="polite"
                  className={`rounded-lg px-4 py-3 text-caption leading-[1.5] ${
                    right ? "bg-success-soft text-ink" : "bg-danger-soft text-ink"
                  }`}
                >
                  {fv.status === "bekannter-fehler" && <p className="mb-1 font-semibold text-danger">Typischer Fehler</p>}
                  <RichText spec={spec} source={verdictMessage(fv, field)} />
                </div>
              )}
            </div>
          );
        })}

        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button type="submit" className="btn btn-primary min-h-11 px-5" disabled={locked}>
            Prüfen
          </button>
          {verdict && (
            <button type="button" className="btn btn-secondary min-h-11" onClick={again}>
              Neu eingeben
            </button>
          )}
          {locked && <span className="text-caption text-ink-muted">Gesperrt: Erst die Voraussetzungen nachweisen.</span>}
        </div>
      </form>

      {verdict?.correct && (
        <p className="mt-4 flex items-start gap-2 rounded-lg bg-success-soft px-4 py-3 text-ui" role="status">
          <CheckIcon className="mt-0.5 shrink-0 text-success" />
          {justProved ? "Richtig. „Anwenden“ ist jetzt nachgewiesen." : "Richtig. „Anwenden“ war schon nachgewiesen; das zählt als Übung."}
        </p>
      )}
      {!verdict && proven && (
        <p className="mt-4 text-caption text-ink-muted">„Anwenden“ ist nachgewiesen. Du kannst trotzdem üben.</p>
      )}
    </section>
  );
}
