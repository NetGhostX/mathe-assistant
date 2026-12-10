"use client";

import { useCallback, useState } from "react";

import { Tex } from "@/components/math/Tex";
import { AlertIcon, CheckIcon, CrossIcon, MinusIcon, PlusIcon } from "@/components/ui/icons";
import { absTex, absText, arctanVerdict, QUADRANT_TEXT, readout } from "@/lib/math/complex";
import { complexTex, complexText, displayNumber } from "@/lib/math/format";
import type { AbilityMap } from "@/lib/progress/status";
import type { Attempt } from "@/lib/progress/types";
import type { LessonSpec } from "@/lib/spec/schema";
import { useTheme } from "@/lib/ui/theme";

import { ComplexPlane } from "./ComplexPlane";
import { Nachweis } from "./Nachweis";
import { PruefeDich } from "./PruefeDich";

export function Labor({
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
  const { theme } = useTheme();
  const range = spec.lab.range;
  const [z, setZ] = useState(spec.lab.start);
  const r = readout(z.a, z.b);
  const verdict = arctanVerdict(r);
  const clamp = (v: number) => Math.max(-range, Math.min(range, v));
  const set = useCallback((a: number, b: number) => setZ({ a, b }), []);

  const onKey = (e: React.KeyboardEvent) => {
    const moves: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    const m = moves[e.key];
    if (!m) return;
    e.preventDefault();
    setZ((p) => ({ a: clamp(p.a + m[0]), b: clamp(p.b + m[1]) }));
  };

  const quadrant = QUADRANT_TEXT[r.quadrant];
  const spoken =
    r.quadrant === "ursprung"
      ? "z = 0, Betrag 0, kein Winkel"
      : `z = ${complexText(z.a, z.b)}, Betrag ${absText(r)}, Argument ${displayNumber(r.argDeg ?? "")} Grad, ${
          quadrant.short === "—" ? quadrant.long : `${["I", "II", "III", "IV"].indexOf(quadrant.short) + 1}. Quadrant`
        }`;

  return (
    <section aria-labelledby="labor-title" className="wb-lab scroll-col flex flex-col gap-5 border-line-subtle p-4 sm:p-6 lg:border-l lg:p-8">
      <div className="flex items-baseline justify-between gap-4">
        <p className="eyebrow" id="labor-title">
          [B] Labor · Geometrische Ansicht
        </p>
        <p className="text-caption text-ink-muted">Zieh den Punkt</p>
      </div>

      <div
        className="relative aspect-square max-h-[58dvh] w-full overflow-hidden rounded-2xl border border-line-subtle bg-surface"
        tabIndex={0}
        role="application"
        aria-label="Komplexe Ebene. Zieh den Punkt oder verschiebe ihn mit den Pfeiltasten."
        aria-describedby="labor-live"
        onKeyDown={onKey}
      >
        <ComplexPlane a={z.a} b={z.b} range={range} theme={theme} onChange={set} />
      </div>
      <p id="labor-live" className="sr-only" aria-live="polite">
        {spoken}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="eyebrow mr-1">Probier</span>
          {spec.lab.presets.map((p) => {
            const active = p.a === z.a && p.b === z.b;
            return (
              <button
                key={`${p.a},${p.b}`}
                type="button"
                className="chip hover:border-line-strong aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-canvas"
                aria-pressed={active}
                aria-label={`z = ${complexText(p.a, p.b)}`}
                onClick={() => setZ(p)}
              >
                <Tex tex={complexTex(p.a, p.b)} />
              </button>
            );
          })}
        </div>
        <div className="flex gap-2">
          {(["a", "b"] as const).map((k) => (
            <div key={k} className="flex items-center rounded-pill border border-line" role="group" aria-label={`${k} ändern`}>
              <button
                type="button"
                className="grid size-9 place-items-center rounded-pill text-ink hover:bg-surface-sunken disabled:opacity-40"
                onClick={() => setZ((p) => ({ ...p, [k]: clamp(p[k] - 1) }))}
                disabled={z[k] <= -range}
                aria-label={`${k} um 1 verkleinern`}
              >
                <MinusIcon size={14} />
              </button>
              <span className="min-w-12 text-center font-mono text-mono-metric tabular" aria-live="polite">
                <span className="font-display text-[16px] italic text-ink-muted">{k}</span> {z[k] < 0 ? `−${-z[k]}` : z[k]}
              </span>
              <button
                type="button"
                className="grid size-9 place-items-center rounded-pill text-ink hover:bg-surface-sunken disabled:opacity-40"
                onClick={() => setZ((p) => ({ ...p, [k]: clamp(p[k] + 1) }))}
                disabled={z[k] >= range}
                aria-label={`${k} um 1 vergrößern`}
              >
                <PlusIcon size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>

      <dl className="grid grid-cols-3 border-y border-line-subtle">
        <div className="py-4 pr-3">
          <dt className="eyebrow">Betrag |z|</dt>
          <dd className="mt-2 text-metric tabular">
            <Tex tex={absTex(r)} />
          </dd>
          <dd className="mt-1 font-mono text-caption tabular text-ink-muted">≈ {r.absApprox}</dd>
        </div>
        <div className="border-l border-line-subtle px-3 py-4">
          <dt className="eyebrow">Argument φ</dt>
          {r.argDeg === null ? (
            <>
              <dd className="mt-2 text-metric text-ink-muted">—</dd>
              <dd className="mt-1 text-caption text-ink-muted">im Ursprung nicht definiert</dd>
            </>
          ) : (
            <>
              <dd className="mt-2 text-metric tabular">
                {displayNumber(r.argDeg)}
                <span className="text-ink-muted">°</span>
              </dd>
              <dd className="mt-1 font-mono text-caption tabular text-ink-muted">≈ {(r.argRad ?? "").replace("-", "−")} rad · Hauptwert</dd>
            </>
          )}
        </div>
        <div className="border-l border-line-subtle py-4 pl-3">
          <dt className="eyebrow">Quadrant</dt>
          <dd className="mt-2 text-metric">{quadrant.short}</dd>
          <dd className="mt-1 text-caption text-ink-muted">{quadrant.long}</dd>
        </div>
      </dl>

      <ArctanNote verdict={verdict} arctanDeg={r.arctanDeg} argDeg={r.argDeg} />

      <PruefeDich spec={spec} abilities={abilities} onAttempt={onAttempt} locked={locked} />
      <Nachweis spec={spec} abilities={abilities} />
    </section>
  );
}

function ArctanNote({
  verdict,
  arctanDeg,
  argDeg,
}: {
  verdict: ReturnType<typeof arctanVerdict>;
  arctanDeg: string | null;
  argDeg: string | null;
}) {
  const shortcut = <Tex tex="\arctan(b/a)" />;
  if (verdict === "stimmt") {
    return (
      <p className="flex items-start gap-2 rounded-lg bg-success-soft px-4 py-3 text-ui text-ink" role="status">
        <CheckIcon className="mt-0.5 shrink-0 text-success" />
        <span>
          {shortcut} = {displayNumber(arctanDeg ?? "")}° – stimmt hier, weil <Tex tex="a > 0" />.
        </span>
      </p>
    );
  }
  if (verdict === "falsch") {
    return (
      <p className="flex items-start gap-2 rounded-lg bg-danger-soft px-4 py-3 text-ui text-ink" role="status">
        <CrossIcon className="mt-0.5 shrink-0 text-danger" />
        <span>
          {shortcut} = {displayNumber(arctanDeg ?? "")}° – falsch hier, weil <Tex tex="a < 0" />: Der Punkt liegt links. atan2 gibt{" "}
          {displayNumber(argDeg ?? "")}°.
        </span>
      </p>
    );
  }
  if (verdict === "undefiniert") {
    return (
      <p className="flex items-start gap-2 rounded-lg bg-warning-soft px-4 py-3 text-ui text-ink" role="status">
        <AlertIcon className="mt-0.5 shrink-0 text-warning" />
        <span>
          {shortcut} geht hier nicht: <Tex tex="a = 0" />, und durch 0 kann man nicht teilen. atan2 gibt {displayNumber(argDeg ?? "")}°.
        </span>
      </p>
    );
  }
  return (
    <p className="flex items-start gap-2 rounded-lg bg-warning-soft px-4 py-3 text-ui text-ink" role="status">
      <AlertIcon className="mt-0.5 shrink-0 text-warning" />
      <span>
        Im Ursprung ist <Tex tex="|z| = 0" />. Ein Pfeil der Länge 0 hat keine Richtung, also auch kein Argument.
      </span>
    </p>
  );
}
