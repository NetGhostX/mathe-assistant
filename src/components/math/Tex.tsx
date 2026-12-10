import katex from "katex";

/** KaTeX, rendered to HTML on the server and the client alike. Maths takes the text colour around it. */
export function Tex({ tex, display = false, className }: { tex: string; display?: boolean; className?: string }) {
  const html = katex.renderToString(tex, {
    displayMode: display,
    throwOnError: false,
    strict: "ignore",
    output: "htmlAndMathml",
  });
  return (
    <span
      className={display ? `math-display block ${className ?? ""}` : className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
