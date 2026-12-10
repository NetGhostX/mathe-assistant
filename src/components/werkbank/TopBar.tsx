"use client";

import { AbilityBars } from "@/components/ui/AbilityRing";
import { FocusIcon, MenuIcon, MoonIcon, SearchIcon, SunIcon } from "@/components/ui/icons";
import { provenCount, type AbilityMap } from "@/lib/progress/status";
import type { Chapter, Course, LessonSpec } from "@/lib/spec/schema";
import { useTheme } from "@/lib/ui/theme";

export function TopBar({
  course,
  chapter,
  spec,
  abilities,
  fokus,
  onFokus,
  onOpenRail,
  devSeed,
  onReset,
}: {
  course: Course;
  chapter: Chapter;
  spec: LessonSpec;
  abilities: AbilityMap;
  fokus: boolean;
  onFokus: () => void;
  onOpenRail: () => void;
  devSeed: boolean;
  onReset: () => void;
}) {
  const { theme, setTheme } = useTheme();
  const proven = provenCount(abilities);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line-subtle bg-canvas px-4 lg:gap-6 lg:px-6">
      <button
        type="button"
        onClick={onOpenRail}
        className="btn btn-secondary px-2.5 lg:hidden"
        aria-label="Werkzeugkasten öffnen"
      >
        <MenuIcon />
      </button>

      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className="grid size-7 shrink-0 place-items-center rounded-sm bg-ink font-display text-[19px] italic leading-none text-canvas"
        >
          i
        </span>
        <div className="hidden leading-tight sm:block">
          <div className="text-ui font-semibold">{course.title}</div>
          <div className="text-caption text-ink-muted">{course.subtitle}</div>
        </div>
      </div>

      <nav aria-label="Brotkrumen" className="hidden min-w-0 border-l border-line-subtle pl-6 text-ui sm:block">
        <ol className="flex min-w-0 items-center gap-2 truncate">
          <li className="text-ink-muted">{chapter.title}</li>
          <li aria-hidden="true" className="text-ink-muted">
            /
          </li>
          <li aria-current="page" className="truncate text-ink">
            {spec.id} {spec.title}
          </li>
        </ol>
      </nav>

      <div className="ml-auto flex items-center gap-2 lg:gap-4">
        {devSeed && (
          <div className="hidden items-center gap-2 sm:flex">
            <span className="chip border-warning text-warning" title="3.1 und 3.2 zählen nur in der Entwicklung als nachgewiesen">
              Entwicklermodus
            </span>
            <button type="button" className="btn btn-secondary" onClick={onReset}>
              Zurücksetzen
            </button>
          </div>
        )}

        <label className="relative hidden 3xl:block">
          <span className="sr-only">Werkzeug oder Aufgabe suchen (kommt später)</span>
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            disabled
            placeholder="Werkzeug oder Aufgabe suchen"
            title="Die Suche kommt später."
            className="h-9 w-72 rounded-pill border border-line bg-surface-sunken pl-9 pr-3 text-ui text-ink placeholder:text-ink-muted disabled:cursor-not-allowed"
          />
        </label>

        <div className="flex items-center gap-2.5" aria-live="polite">
          <span className="eyebrow hidden sm:inline">Nachweis</span>
          <AbilityBars abilities={abilities} />
          <span className="font-mono text-mono-metric tabular">
            {proven}/4
          </span>
        </div>

        <button type="button" className="btn btn-secondary" aria-pressed={fokus} onClick={onFokus}>
          <FocusIcon />
          <span className="hidden sm:inline">Fokus</span>
        </button>

        <button
          type="button"
          className="btn btn-secondary px-2.5"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          aria-label={theme === "dark" ? "Helles Design einschalten" : "Dunkles Design einschalten"}
        >
          {theme === "dark" ? <SunIcon /> : <MoonIcon />}
        </button>
      </div>
    </header>
  );
}
