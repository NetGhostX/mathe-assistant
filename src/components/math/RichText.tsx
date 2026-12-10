import type { LessonSpec } from "@/lib/spec/schema";
import { segments } from "@/lib/spec/text";

import { Tex } from "./Tex";

/** Spec text with **bold**, $maths$ and {{fact}} placeholders. */
export function RichText({ spec, source }: { spec: LessonSpec; source: string }) {
  return (
    <>
      {segments(spec, source).map((s, i) =>
        s.kind === "math" ? (
          <Tex key={i} tex={s.tex} />
        ) : s.bold ? (
          <strong key={i} className="font-semibold text-ink">
            {s.text}
          </strong>
        ) : (
          <span key={i}>{s.text}</span>
        ),
      )}
    </>
  );
}
