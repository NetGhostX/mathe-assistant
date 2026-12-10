"use client";

import { useMemo, useState } from "react";

import { useProgress } from "@/lib/progress/store";
import { abilitiesFor, chapterStates, opensLessons } from "@/lib/progress/status";
import type { Chapter, Course, LessonSpec } from "@/lib/spec/schema";

import { Labor } from "./Labor";
import { Notizen } from "./Notizen";
import { Stage } from "./Stage";
import { TopBar } from "./TopBar";
import { Werkzeugkasten, WerkzeugkastenDrawer } from "./Werkzeugkasten";

export function Werkbank({ spec, chapter, course }: { spec: LessonSpec; chapter: Chapter; course: Course }) {
  const progress = useProgress();
  const [fokus, setFokus] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const states = useMemo(() => chapterStates(chapter, progress.proofs), [chapter, progress.proofs]);
  const current = states.find((s) => s.id === spec.id);
  const abilities = useMemo(() => abilitiesFor(spec.id, progress.proofs), [spec.id, progress.proofs]);
  const opens = useMemo(() => opensLessons(chapter, spec.id), [chapter, spec.id]);

  const rail = <Werkzeugkasten chapter={chapter} course={course} states={states} currentId={spec.id} />;

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <TopBar
        course={course}
        chapter={chapter}
        spec={spec}
        abilities={abilities}
        fokus={fokus}
        onFokus={() => setFokus((f) => !f)}
        onOpenRail={() => setDrawerOpen(true)}
        devSeed={progress.devSeed}
        onReset={progress.reset}
      />
      <main className="werkbank" data-fokus={fokus}>
        <aside className="wb-rail scroll-col border-r border-line-subtle" aria-label="Werkzeugkasten">
          {rail}
        </aside>
        <Stage spec={spec} states={states} opens={opens} locked={current?.status === "gesperrt"} />
        <div className="wb-side">
          <Notizen spec={spec} />
          <Labor spec={spec} abilities={abilities} onAttempt={progress.addAttempt} locked={current?.status === "gesperrt"} />
        </div>
      </main>
      <WerkzeugkastenDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        {rail}
      </WerkzeugkastenDrawer>
    </div>
  );
}
