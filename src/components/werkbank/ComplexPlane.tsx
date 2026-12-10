"use client";

import { useEffect, useId, useRef } from "react";

import { complexText } from "@/lib/math/format";
import type { Theme } from "@/lib/ui/theme";

type Board = import("jsxgraph").Board;
type JXGPoint = import("jsxgraph").Point;
type JXGText = import("jsxgraph").Text;

function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

const minus = (n: number) => (n < 0 ? `−${-n}` : `${n}`);

/**
 * The lab's complex plane (JSXGraph). The point snaps to whole numbers inside
 * −range … range. React owns (a, b); the board follows it and reports drags.
 */
export function ComplexPlane({
  a,
  b,
  range,
  theme,
  onChange,
}: {
  a: number;
  b: number;
  range: number;
  theme: Theme;
  onChange: (a: number, b: number) => void;
}) {
  const id = useId().replace(/:/g, "");
  const boxRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<Board | null>(null);
  const pointRef = useRef<JXGPoint | null>(null);
  const labelRef = useRef<JXGText | null>(null);
  const onChangeRef = useRef(onChange);
  const posRef = useRef({ a, b });

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // build the board; rebuilt when the theme changes so colours follow the tokens
  useEffect(() => {
    let disposed = false;
    let board: Board | null = null;

    void import("jsxgraph").then((mod) => {
      if (disposed || !boxRef.current) return;
      const JXG = mod.default;
      const ink = cssVar("--ink");
      const muted = cssVar("--ink-muted");
      const subtle = cssVar("--line-subtle");
      const line = cssVar("--line");
      const phiColour = cssVar("--phi");
      const pad = 0.85;

      board = JXG.JSXGraph.initBoard(boxRef.current.id, {
        boundingbox: [-range - pad, range + pad, range + pad, -range - pad],
        keepAspectRatio: true,
        axis: false,
        grid: false,
        showCopyright: false,
        showNavigation: false,
        pan: { enabled: false },
        zoom: { enabled: false },
        keyboard: { enabled: false },
        resize: { enabled: true, throttle: 50 },
      } as Partial<import("jsxgraph").BoardAttributes>);
      boardRef.current = board;

      const fixed = { fixed: true, highlight: false, withLabel: false } as const;
      for (let k = -range; k <= range; k++) {
        board.create("segment", [[k, -range], [k, range]], { ...fixed, strokeColor: subtle, strokeWidth: 1 });
        board.create("segment", [[-range, k], [range, k]], { ...fixed, strokeColor: subtle, strokeWidth: 1 });
      }
      const end = range + 0.55;
      board.create("arrow", [[-end, 0], [end, 0]], { ...fixed, strokeColor: muted, strokeWidth: 1.2 });
      board.create("arrow", [[0, -end], [0, end]], { ...fixed, strokeColor: muted, strokeWidth: 1.2 });

      const tick = { ...fixed, fontSize: 12, strokeColor: muted, cssStyle: "font-family: var(--font-mono); font-variant-numeric: tabular-nums;" };
      for (let k = -range; k <= range; k++) {
        if (k === 0) continue;
        board.create("text", [k, -0.28, minus(k)], { ...tick, anchorX: "middle", anchorY: "top" });
        board.create("text", [-0.22, k, minus(k)], { ...tick, anchorX: "right", anchorY: "middle" });
      }
      const axisLabel = { ...fixed, fontSize: 22, strokeColor: muted, cssStyle: "font-family: var(--font-display); font-style: italic;" };
      board.create("text", [end - 0.05, -0.5, "Re"], { ...axisLabel, anchorX: "right", anchorY: "top" });
      board.create("text", [0.25, end - 0.05, "Im"], { ...axisLabel, anchorX: "left", anchorY: "top" });

      const start = posRef.current;
      const origin = board.create("point", [0, 0], { ...fixed, visible: false });
      const P = board.create("point", [start.a, start.b], {
        name: "",
        withLabel: false,
        size: 5,
        face: "o",
        fillColor: ink,
        strokeColor: ink,
        highlightFillColor: ink,
        highlightStrokeColor: line,
        highlightStrokeWidth: 10,
        snapToGrid: true,
        snapSizeX: 1,
        snapSizeY: 1,
        showInfobox: false,
        precision: { touch: 30, mouse: 12 },
      }) as JXGPoint;
      pointRef.current = P;

      const footRe = board.create("point", [() => P.X(), 0], { visible: false, withLabel: false });
      const footIm = board.create("point", [0, () => P.Y()], { visible: false, withLabel: false });
      const helper = { ...fixed, strokeColor: muted, strokeWidth: 1, dash: 2 };
      board.create("segment", [P, footRe], helper);
      board.create("segment", [P, footIm], helper);
      board.create("arrow", [origin, P], { ...fixed, strokeColor: ink, strokeWidth: 2.5, lastArrow: { type: 2, size: 7 } });

      const phi = () => (P.X() === 0 && P.Y() === 0 ? 0 : Math.atan2(P.Y(), P.X()));
      const arcR = 0.75;
      board.create("curve", [(t: number) => arcR * Math.cos(t), (t: number) => arcR * Math.sin(t), 0, phi], {
        ...fixed,
        strokeColor: phiColour,
        strokeWidth: 1.8,
      });
      board.create("text", [() => 1.15 * Math.cos(phi() / 2), () => 1.15 * Math.sin(phi() / 2), "φ"], {
        ...fixed,
        fontSize: 18,
        strokeColor: phiColour,
        anchorX: "middle",
        anchorY: "middle",
        visible: true,
        cssStyle: "font-family: var(--font-display); font-style: italic;",
      });

      const side = () => labelSide(P.X(), P.Y(), range);
      labelRef.current = board.create("text", [() => P.X() + (side().left ? -0.3 : 0.3), () => P.Y() + (side().below ? -0.3 : 0.3), () => `z = ${complexText(P.X(), P.Y())}`], {
        ...fixed,
        fontSize: 20,
        strokeColor: ink,
        anchorX: "left",
        anchorY: "bottom",
        cssStyle: "font-family: var(--font-display); font-style: italic; white-space: nowrap;",
      }) as JXGText;

      P.on("drag", () => {
        const x = Math.max(-range, Math.min(range, Math.round(P.X())));
        const y = Math.max(-range, Math.min(range, Math.round(P.Y())));
        if (x !== P.X() || y !== P.Y()) P.moveTo([x, y]);
        if (x !== posRef.current.a || y !== posRef.current.b) {
          posRef.current = { a: x, b: y };
          onChangeRef.current(x, y);
        }
      });
      placeLabel(board, labelRef.current, start.a, start.b, range);
    });

    return () => {
      disposed = true;
      void import("jsxgraph").then((mod) => {
        if (board) mod.default.JSXGraph.freeBoard(board);
      });
      boardRef.current = null;
      pointRef.current = null;
      labelRef.current = null;
    };
  }, [theme, range]);

  // follow React state (presets, ± buttons, keyboard)
  useEffect(() => {
    posRef.current = { a, b };
    const P = pointRef.current;
    const board = boardRef.current;
    if (!P || !board) return;
    if (P.X() !== a || P.Y() !== b) P.moveTo([a, b]);
    placeLabel(board, labelRef.current, a, b, range);
  }, [a, b, range]);

  return <div id={`plane-${id}`} ref={boxRef} className="jxgbox absolute inset-0 !border-0 !bg-transparent" />;
}

/** Which side of the point the z label sits on: away from the axes, never off the board. */
export function labelSide(a: number, b: number, range: number): { left: boolean; below: boolean } {
  return { left: a < 0 || a >= range - 1, below: b < 0 || b >= range };
}

function placeLabel(board: Board, label: JXGText | null, a: number, b: number, range: number) {
  if (!label) return;
  const { left, below } = labelSide(a, b, range);
  label.setAttribute({ anchorX: left ? "right" : "left", anchorY: below ? "top" : "bottom" } as import("jsxgraph").TextAttributes);
  board.update();
}
