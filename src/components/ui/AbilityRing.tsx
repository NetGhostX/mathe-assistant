import type { AbilityState, LessonStatus } from "@/lib/progress/types";
import { ABILITIES, ABILITY_LABEL, type Ability } from "@/lib/spec/schema";

type AbilityMap = Record<Ability, AbilityState>;

function ringLabel(abilities: AbilityMap): string {
  const proven = ABILITIES.filter((a) => abilities[a] === "nachgewiesen");
  const names = proven.map((a) => ABILITY_LABEL[a]).join(", ");
  return `Fähigkeiten: ${proven.length ? `${names} nachgewiesen, ` : "noch keine nachgewiesen, "}${proven.length} von 4`;
}

/**
 * Four arcs, clockwise from 12 o'clock: Verstehen, Anwenden, Auswählen, Prüfen.
 * Draws only what it is given; status is computed elsewhere.
 */
export function AbilityRing({
  abilities,
  status,
  size = "sm",
}: {
  abilities: AbilityMap;
  status: LessonStatus;
  size?: "sm" | "md";
}) {
  const px = size === "sm" ? 16 : 28;
  const stroke = size === "sm" ? 2 : 3;
  const r = (px - stroke) / 2;
  const c = px / 2;
  const circumference = 2 * Math.PI * r;
  const gap = stroke * 1.1;
  const arc = circumference / 4 - gap;
  const locked = status === "gesperrt";

  return (
    <svg width={px} height={px} viewBox={`0 0 ${px} ${px}`} role="img" aria-label={locked ? "Gesperrt" : ringLabel(abilities)} className="shrink-0">
      {ABILITIES.map((a, i) => {
        const proven = abilities[a] === "nachgewiesen";
        const shaky = abilities[a] === "unsicher";
        const colour = locked ? "var(--line-strong)" : shaky ? "var(--warning)" : proven ? "var(--ink)" : "var(--line)";
        return (
          <circle
            key={a}
            cx={c}
            cy={c}
            r={r}
            fill="none"
            stroke={colour}
            strokeWidth={stroke}
            strokeDasharray={locked ? `1.5 2` : `${arc} ${circumference - arc}`}
            strokeDashoffset={locked ? 0 : -(i * (circumference / 4) + gap / 2)}
            transform={`rotate(-90 ${c} ${c})`}
            style={{ transition: "stroke var(--duration-reveal) var(--ease-out-expo)" }}
          />
        );
      })}
      {status === "gemeistert" && <circle cx={c} cy={c} r={stroke} fill="var(--ink)" />}
    </svg>
  );
}

/** The top bar variant: four 16×4 bars in ring order. */
export function AbilityBars({ abilities }: { abilities: AbilityMap }) {
  return (
    <span className="flex items-center gap-0.5" role="img" aria-label={ringLabel(abilities)}>
      {ABILITIES.map((a) => (
        <span
          key={a}
          className="h-1 w-4 rounded-full"
          style={{
            background: abilities[a] === "nachgewiesen" ? "var(--ink)" : abilities[a] === "unsicher" ? "var(--warning)" : "var(--line)",
            transition: "background-color var(--duration-reveal) var(--ease-out-expo)",
          }}
        />
      ))}
    </span>
  );
}
