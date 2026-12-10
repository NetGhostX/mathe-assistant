"use client";

import { RichText } from "@/components/math/RichText";
import { AbilityRing } from "@/components/ui/AbilityRing";
import { CheckIcon } from "@/components/ui/icons";
import { provenCount, type AbilityMap } from "@/lib/progress/status";
import { ABILITIES, ABILITY_LABEL, type Ability, type LessonSpec } from "@/lib/spec/schema";

/** Abilities that can be proven in this first version; the others get their tasks later. */
const PROVABLE_NOW: Ability[] = ["anwenden"];

export function Nachweis({ spec, abilities }: { spec: LessonSpec; abilities: AbilityMap }) {
  const proven = provenCount(abilities);
  return (
    <section aria-labelledby="nachweis-title" className="rounded-2xl border border-line-subtle bg-surface p-6">
      <div className="flex items-center gap-3">
        <AbilityRing abilities={abilities} status={proven === 4 ? "nachgewiesen" : proven > 0 ? "in-arbeit" : "offen"} size="md" />
        <div>
          <h3 id="nachweis-title" className="eyebrow">
            Nachweis
          </h3>
          <p className="text-ui text-ink">
            <span className="font-mono tabular">{proven}</span> von 4 Fähigkeiten nachgewiesen
          </p>
        </div>
      </div>
      <ul className="mt-4">
        {ABILITIES.map((a) => {
          const done = abilities[a] === "nachgewiesen";
          const later = !done && !PROVABLE_NOW.includes(a);
          return (
            <li key={a} className="grid grid-cols-1 items-start gap-1 border-t border-line-subtle py-3 sm:grid-cols-[1fr_auto] sm:gap-4">
              <div>
                <div className="text-ui font-semibold text-ink">{ABILITY_LABEL[a]}</div>
                <div className="mt-0.5 text-caption text-ink-secondary">
                  <RichText spec={spec} source={spec.abilities[a]} />
                </div>
              </div>
              <div className="flex items-center gap-1.5 whitespace-nowrap text-caption">
                {done ? (
                  <>
                    <CheckIcon size={14} className="text-success" />
                    <span className="text-success">Nachgewiesen</span>
                  </>
                ) : later ? (
                  <span className="text-ink-muted">Offen · Aufgaben folgen</span>
                ) : (
                  <span className="text-ink-secondary">Offen · Prüfe dich</span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
