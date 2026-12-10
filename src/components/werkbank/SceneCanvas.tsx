"use client";

import { Tex } from "@/components/math/Tex";
import { RichText } from "@/components/math/RichText";
import { complexTex } from "@/lib/math/format";
import type { LessonSpec } from "@/lib/spec/schema";
import { resolveTex } from "@/lib/spec/text";
import type { TimedChapter } from "@/lib/spec/video";

/**
 * Placeholder for the Manim video: a drawn complex plane that changes per chapter
 * and follows the playhead. All numbers come from the lesson spec.
 */

const W = 1600;
const H = 900;

interface Plane {
  ox: number;
  oy: number;
  u: number;
  xmin: number;
  xmax: number;
  ymin: number;
  ymax: number;
}

const PLANE_MAIN: Plane = { ox: 300, oy: 660, u: 100, xmin: -1.4, xmax: 5.6, ymin: -1.1, ymax: 5.5 };
const PLANE_CENTRED: Plane = { ox: 450, oy: 460, u: 68, xmin: -5.3, xmax: 5.4, ymin: -5.2, ymax: 5.4 };

/** 0 → 1 between `from` and `from + dur` seconds, settling slowly (ease-out). */
function ramp(local: number, from: number, dur = 2.5): number {
  const t = Math.min(1, Math.max(0, (local - from) / dur));
  return 1 - (1 - t) ** 3;
}

function at(chapter: TimedChapter, i: number): number {
  return chapter.narration[i]?.at ?? chapter.seconds;
}

function Axes({ p, reveal = 1, revealIm = 1 }: { p: Plane; reveal?: number; revealIm?: number }) {
  const X = (x: number) => p.ox + p.u * x;
  const Y = (y: number) => p.oy - p.u * y;
  const xs: number[] = [];
  for (let x = Math.ceil(p.xmin); x <= Math.floor(p.xmax); x++) xs.push(x);
  const ys: number[] = [];
  for (let y = Math.ceil(p.ymin); y <= Math.floor(p.ymax); y++) ys.push(y);
  const reX = X(p.xmin) + (X(p.xmax) - X(p.xmin)) * reveal;
  const imY = Y(p.ymin) - (Y(p.ymin) - Y(p.ymax)) * revealIm;
  return (
    <g>
      <g stroke="var(--line-subtle)" strokeWidth={1.5} opacity={Math.min(reveal, revealIm)}>
        {xs.map((x) => (
          <line key={`gx${x}`} x1={X(x)} x2={X(x)} y1={Y(p.ymin)} y2={Y(p.ymax)} />
        ))}
        {ys.map((y) => (
          <line key={`gy${y}`} x1={X(p.xmin)} x2={X(p.xmax)} y1={Y(y)} y2={Y(y)} />
        ))}
      </g>
      <g stroke="var(--ink-muted)" strokeWidth={2.5} fill="none">
        <line x1={X(p.xmin)} y1={Y(0)} x2={reX} y2={Y(0)} />
        {reveal > 0.98 && <path d={`M${reX - 14} ${Y(0) - 8} L${reX} ${Y(0)} L${reX - 14} ${Y(0) + 8}`} />}
        {revealIm > 0 && <line x1={X(0)} y1={Y(p.ymin)} x2={X(0)} y2={imY} />}
        {revealIm > 0.98 && <path d={`M${X(0) - 8} ${imY + 14} L${X(0)} ${imY} L${X(0) + 8} ${imY + 14}`} />}
      </g>
      <g fill="var(--ink-muted)" fontFamily="var(--font-display)" fontStyle="italic" fontSize={40}>
        <text x={reX - 10} y={Y(0) + 52} textAnchor="end" opacity={reveal}>
          Re
        </text>
        <text x={X(0) + 18} y={imY + 30} opacity={revealIm}>
          Im
        </text>
        <text x={X(0) - 16} y={Y(0) + 42} textAnchor="end" fontSize={34} opacity={Math.min(reveal, revealIm)}>
          0
        </text>
      </g>
      <g fill="var(--ink-muted)" fontFamily="var(--font-mono)" fontSize={20} opacity={Math.min(reveal, revealIm) * 0.9}>
        {xs
          .filter((x) => x !== 0)
          .map((x) => (
            <text key={`tx${x}`} x={X(x)} y={Y(0) + 30} textAnchor="middle">
              {x < 0 ? `−${-x}` : x}
            </text>
          ))}
        {ys
          .filter((y) => y !== 0)
          .map((y) => (
            <text key={`ty${y}`} x={X(0) - 14} y={Y(y) + 7} textAnchor="end">
              {y < 0 ? `−${-y}` : y}
            </text>
          ))}
      </g>
    </g>
  );
}

function arcPath(p: Plane, r: number, from: number, to: number): string {
  const X = (x: number) => p.ox + p.u * x;
  const Y = (y: number) => p.oy - p.u * y;
  const steps = 48;
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const t = from + ((to - from) * i) / steps;
    d += `${i === 0 ? "M" : "L"}${X(r * Math.cos(t)).toFixed(1)} ${Y(r * Math.sin(t)).toFixed(1)} `;
  }
  return d;
}

function Arrow({ p, a, b, colour = "var(--ink)", width = 5, dashed = false, opacity = 1 }: {
  p: Plane;
  a: number;
  b: number;
  colour?: string;
  width?: number;
  dashed?: boolean;
  opacity?: number;
}) {
  const x2 = p.ox + p.u * a;
  const y2 = p.oy - p.u * b;
  const ang = Math.atan2(y2 - p.oy, x2 - p.ox);
  const len = 22;
  const hx = x2 - len * Math.cos(ang);
  const hy = y2 - len * Math.sin(ang);
  const nx = 10 * Math.sin(ang);
  const ny = -10 * Math.cos(ang);
  return (
    <g opacity={opacity}>
      <line x1={p.ox} y1={p.oy} x2={hx} y2={hy} stroke={colour} strokeWidth={width} strokeDasharray={dashed ? "12 10" : undefined} strokeLinecap="round" />
      <path d={`M${x2} ${y2} L${hx + nx} ${hy + ny} L${hx - nx} ${hy - ny} Z`} fill={colour} />
    </g>
  );
}

function Dot({ p, a, b, pulse = false, opacity = 1 }: { p: Plane; a: number; b: number; pulse?: boolean; opacity?: number }) {
  const cx = p.ox + p.u * a;
  const cy = p.oy - p.u * b;
  return (
    <g opacity={opacity}>
      {pulse && <circle cx={cx} cy={cy} r={26} fill="none" stroke="var(--line-strong)" strokeWidth={2} className="scene-pulse" />}
      <circle cx={cx} cy={cy} r={11} fill="var(--ink)" />
    </g>
  );
}

function Label({ p, a, b, tex, dx = 24, dy = -24, opacity = 1 }: { p: Plane; a: number; b: number; tex: string; dx?: number; dy?: number; opacity?: number }) {
  const x = p.ox + p.u * a + dx;
  const y = p.oy - p.u * b + dy;
  return (
    <foreignObject x={dx < 0 ? x - 360 : x} y={y - 40} width={360} height={60} opacity={opacity}>
      <div className={`scene-label ${dx < 0 ? "text-right" : ""}`}>
        <Tex tex={tex} />
      </div>
    </foreignObject>
  );
}

function SceneFrage({ spec, chapter, local }: SceneProps) {
  const { a, b } = spec.lab.start;
  const p = PLANE_MAIN;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full">
      <Axes p={p} />
      <line
        x1={p.ox}
        y1={p.oy}
        x2={p.ox + p.u * a}
        y2={p.oy - p.u * b}
        stroke="var(--line-strong)"
        strokeWidth={3}
        strokeDasharray="10 12"
        opacity={ramp(local, at(chapter, 0) + 3)}
      />
      <Dot p={p} a={a} b={b} pulse />
      <Label p={p} a={a} b={b} tex={complexTex(a, b)} />
    </svg>
  );
}

function SceneEbene({ spec, chapter, local }: SceneProps) {
  const { a, b } = spec.lab.start;
  const p = PLANE_MAIN;
  const re = ramp(local, at(chapter, 0), 6);
  const im = ramp(local, at(chapter, 1), 6);
  const goRight = ramp(local, at(chapter, 2), 5);
  const goUp = ramp(local, at(chapter, 3), 5);
  const arrow = ramp(local, at(chapter, 5), 3);
  const x = a * goRight;
  const y = b * goUp;
  const X = (v: number) => p.ox + p.u * v;
  const Y = (v: number) => p.oy - p.u * v;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full">
      <Axes p={p} reveal={re} revealIm={im} />
      {goRight > 0 && (
        <g stroke="var(--ink-secondary)" strokeWidth={3} strokeDasharray="8 8">
          <line x1={X(0)} y1={Y(0)} x2={X(x)} y2={Y(0)} />
          {goUp > 0 && <line x1={X(a)} y1={Y(0)} x2={X(a)} y2={Y(y)} />}
        </g>
      )}
      {goRight > 0 && <Label p={p} a={a / 2} b={0} tex={`${a}`} dx={-6} dy={58} opacity={goRight} />}
      {goUp > 0 && <Label p={p} a={a} b={b / 2} tex={`${b}`} dx={18} dy={14} opacity={goUp} />}
      {arrow > 0 && <Arrow p={p} a={a} b={b} opacity={arrow} />}
      {goRight > 0 && <Dot p={p} a={x} b={y} />}
      {goUp > 0.99 && <Label p={p} a={a} b={b} tex={complexTex(a, b)} opacity={ramp(local, at(chapter, 4), 2)} />}
    </svg>
  );
}

function SceneBetrag({ spec, chapter, local }: SceneProps) {
  const { a, b } = spec.lab.start;
  const p = PLANE_MAIN;
  const X = (v: number) => p.ox + p.u * v;
  const Y = (v: number) => p.oy - p.u * v;
  const tri = ramp(local, at(chapter, 0), 3);
  const hyp = ramp(local, at(chapter, 2), 3);
  const angle = ramp(local, at(chapter, 3), 4);
  const phi = Math.atan2(b, a);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full">
      <Axes p={p} />
      <path d={`M${X(0)} ${Y(0)} L${X(a)} ${Y(0)} L${X(a)} ${Y(b)} Z`} fill="var(--surface-raised)" opacity={tri * 0.9} />
      <g stroke="var(--ink-secondary)" strokeWidth={3} opacity={tri}>
        <line x1={X(0)} y1={Y(0)} x2={X(a)} y2={Y(0)} />
        <line x1={X(a)} y1={Y(0)} x2={X(a)} y2={Y(b)} />
        <path d={`M${X(a) - 26} ${Y(0)} L${X(a) - 26} ${Y(0) - 26} L${X(a)} ${Y(0) - 26}`} fill="none" strokeWidth={2} />
      </g>
      <Label p={p} a={a / 2} b={0} tex={`${a}`} dx={-6} dy={58} opacity={tri} />
      <Label p={p} a={a} b={b / 2} tex={`${b}`} dx={18} dy={14} opacity={tri} />
      <Arrow p={p} a={a} b={b} width={5 + hyp * 2} />
      {angle > 0 && (
        <>
          <path d={arcPath(p, 1.3, 0, phi * angle)} stroke="var(--phi)" strokeWidth={4} fill="none" />
          <foreignObject x={X(1.55 * Math.cos(phi / 2)) - 10} y={Y(1.55 * Math.sin(phi / 2)) - 34} width={80} height={60} opacity={angle}>
            <div className="scene-label" style={{ color: "var(--phi)" }}>
              <Tex tex="\varphi" />
            </div>
          </foreignObject>
        </>
      )}
      <Dot p={p} a={a} b={b} />
      <Label p={p} a={a} b={b} tex={`|z| = ${resolveTex(spec, "{{main.abs}}")}`} dx={-40} dy={-30} opacity={hyp} />
    </svg>
  );
}

function SceneSignale({ spec, chapter, local }: SceneProps) {
  const p = PLANE_CENTRED;
  const X = (v: number) => p.ox + p.u * v;
  const Y = (v: number) => p.oy - p.u * v;
  const step = [1, 2, 3, 4].filter((i) => local >= at(chapter, i)).length; // 0 … 4
  const z = spec.lab.start;
  const w = spec.exercises[0]?.z ?? { a: -1, b: 1 };
  // powers of 1 + i, computed, not typed: (1+i)^k
  const powers: { a: number; b: number }[] = [];
  let pa = 1;
  let pb = 1;
  for (let k = 1; k <= 4; k++) {
    powers.push({ a: pa, b: pb });
    [pa, pb] = [pa - pb, pa + pb];
  }
  const rotated = { a: -z.b, b: z.a };
  const show = (i: number) => ramp(local, at(chapter, i), 2);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full">
      <Axes p={p} />
      {step === 1 && (
        <g opacity={show(1)}>
          <line x1={X(w.a)} y1={Y(w.b)} x2={X(z.a)} y2={Y(z.b)} stroke="var(--ink)" strokeWidth={4} strokeDasharray="12 10" />
          <Dot p={p} a={z.a} b={z.b} />
          <Dot p={p} a={w.a} b={w.b} />
          <Label p={p} a={z.a} b={z.b} tex="z" />
          <Label p={p} a={w.a} b={w.b} tex="w" dx={-24} />
          <Label p={p} a={(z.a + w.a) / 2} b={(z.b + w.b) / 2} tex="|z - w|" dx={-30} dy={-30} />
        </g>
      )}
      {step === 2 && (
        <g opacity={show(2)}>
          <Arrow p={p} a={z.a} b={z.b} />
          <Arrow p={p} a={rotated.a} b={rotated.b} dashed colour="var(--ink-secondary)" />
          <path d={arcPath(p, 2.2, Math.atan2(z.b, z.a), Math.atan2(rotated.b, rotated.a))} stroke="var(--phi)" strokeWidth={4} fill="none" />
        </g>
      )}
      {step === 3 && (
        <g opacity={show(3)}>
          {powers.map((q, i) => (
            <Arrow key={i} p={p} a={q.a} b={q.b} colour={i === powers.length - 1 ? "var(--ink)" : "var(--ink-muted)"} width={i === powers.length - 1 ? 5 : 3} />
          ))}
          <Label p={p} a={1} b={1} tex="1 + i" />
        </g>
      )}
      {step === 4 && (
        <g opacity={show(4)}>
          <circle cx={X(2)} cy={Y(0)} r={p.u} fill="var(--ink)" fillOpacity={0.12} stroke="var(--ink)" strokeWidth={3} />
          <circle cx={X(2)} cy={Y(0)} r={7} fill="var(--ink)" />
        </g>
      )}
    </svg>
  );
}

function SceneBeispiel({ spec, chapter, local }: SceneProps) {
  const ex = spec.exercises[0]?.z ?? { a: -1, b: 1 };
  const p = { ...PLANE_CENTRED, u: 150, xmin: -2.6, xmax: 2.6, ymin: -2.6, ymax: 2.6 };
  const X = (v: number) => p.ox + p.u * v;
  const Y = (v: number) => p.oy - p.u * v;
  const quad = ramp(local, at(chapter, 0) + 2, 3);
  const abs = ramp(local, at(chapter, 1), 3);
  const wrong = ramp(local, at(chapter, 2), 3);
  const right = ramp(local, at(chapter, 3), 4);
  const phi = Math.atan2(ex.b, ex.a);
  const arctan = Math.atan(ex.b / ex.a);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full">
      <rect x={X(-2.6)} y={Y(2.6)} width={2.6 * p.u} height={2.6 * p.u} fill="var(--surface-raised)" opacity={quad * 0.8} />
      <Axes p={p} />
      <foreignObject x={X(-2.5)} y={Y(2.5)} width={320} height={50} opacity={quad}>
        <div className="scene-label scene-small">2. Quadrant</div>
      </foreignObject>
      {wrong > 0 && (
        <g opacity={wrong * (1 - right * 0.6)}>
          <Arrow p={p} a={Math.cos(arctan) * Math.SQRT2} b={Math.sin(arctan) * Math.SQRT2} colour="var(--danger)" dashed width={4} />
          <path d={arcPath(p, 0.6, 0, arctan * wrong)} stroke="var(--danger)" strokeWidth={3} fill="none" />
        </g>
      )}
      <Arrow p={p} a={ex.a} b={ex.b} width={5 + abs * 2} />
      {right > 0 && <path d={arcPath(p, 0.55, 0, phi * right)} stroke="var(--phi)" strokeWidth={4} fill="none" />}
      <Dot p={p} a={ex.a} b={ex.b} />
      <Label p={p} a={ex.a} b={ex.b} tex={complexTex(ex.a, ex.b)} dx={-24} />
    </svg>
  );
}

interface SceneProps {
  spec: LessonSpec;
  chapter: TimedChapter;
  local: number;
}

const SCENES = {
  frage: SceneFrage,
  ebene: SceneEbene,
  betrag: SceneBetrag,
  signale: SceneSignale,
  beispiel: SceneBeispiel,
} as const;

export function SceneCanvas({ spec, chapter, local }: SceneProps) {
  const Scene = SCENES[chapter.scene];
  const signalStep = [1, 2, 3, 4].filter((i) => local >= at(chapter, i)).length;
  return (
    <div className="scene absolute inset-0">
      <Scene spec={spec} chapter={chapter} local={local} />
      <div className="absolute right-[4%] top-[16%] flex w-[40%] flex-col gap-[1.6cqw]">
        <p className="scene-headline">
          <RichText spec={spec} source={chapter.headline} />
        </p>
        {chapter.scene === "signale" && (
          <ol className="mt-[1cqw] flex flex-col gap-[1.1cqw]">
            {spec.notes.signals.map((s, i) => (
              <li
                key={i}
                className="scene-board grid grid-cols-[2.4cqw_1fr] transition-opacity"
                style={{ opacity: signalStep === i + 1 ? 1 : signalStep > i ? 0.45 : 0.18 }}
              >
                <span className="font-mono text-ink-muted">{String(i + 1).padStart(2, "0")}</span>
                <span>
                  <RichText spec={spec} source={s.signal} />
                  <span className="block text-ink-muted">
                    → <RichText spec={spec} source={s.tool} />
                  </span>
                </span>
              </li>
            ))}
          </ol>
        )}
        <div className="flex flex-col gap-[1cqw]">
          {chapter.board.map((line, i) => (
            <div
              key={i}
              className={`scene-board flex items-center gap-[0.8cqw] ${line.wrong ? "text-danger" : ""}`}
              style={{ opacity: ramp(local, line.at, 1.5), transform: `translateY(${(1 - ramp(local, line.at, 1.5)) * 12}px)` }}
              aria-hidden={local < line.at}
            >
              <Tex tex={resolveTex(spec, line.tex)} />
              {line.wrong && <span aria-label="falsch">✕</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
