"use client";

import { useEffect, useRef } from "react";

type MathfieldElement = import("mathlive").MathfieldElement;

let configured = false;

/** One-time MathLive setup: decimal comma, German, local fonts, no sounds, a small keyboard. */
async function loadMathLive() {
  const ml = await import("mathlive");
  if (!configured) {
    configured = true;
    ml.MathfieldElement.decimalSeparator = ",";
    ml.MathfieldElement.locale = "de";
    ml.MathfieldElement.fontsDirectory = "/mathlive/fonts";
    ml.MathfieldElement.soundsDirectory = null;
    const keyboard = window.mathVirtualKeyboard;
    keyboard.layouts = [
      {
        label: "123",
        rows: [
          ["7", "8", "9", { latex: "\\frac{#@}{#?}", label: "a/b" }, { latex: "\\sqrt{#0}", label: "√" }],
          ["4", "5", "6", { latex: "\\pi", label: "π" }, { latex: "^{\\circ}", label: "°" }],
          ["1", "2", "3", { latex: "-", label: "−" }, { latex: "i", label: "i" }],
          ["0", { latex: "{,}", label: "," }, "[left]", "[right]", "[backspace]"],
        ],
      },
    ];
  }
  return ml;
}

/**
 * A MathLive input dressed as a Hairline input. MathLive is a custom element,
 * so it is created in the browser and mounted into a plain div.
 */
export function MathField({
  id,
  label,
  placeholder,
  value,
  onChange,
  onSubmit,
  invalid,
  describedBy,
  disabled,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (latex: string) => void;
  onSubmit?: () => void;
  invalid?: boolean;
  describedBy?: string;
  disabled?: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const field = useRef<MathfieldElement | null>(null);
  const handlers = useRef({ onChange, onSubmit });
  // what the field itself last reported; only other values (e.g. a reset) are pushed back in
  const emitted = useRef(value);

  useEffect(() => {
    handlers.current = { onChange, onSubmit };
  }, [onChange, onSubmit]);

  useEffect(() => {
    let cancelled = false;
    void loadMathLive().then((ml) => {
      if (cancelled || !host.current || field.current) return;
      const mf = new ml.MathfieldElement();
      mf.id = id;
      mf.setAttribute("aria-label", label);
      mf.setAttribute("placeholder", `\\text{${placeholder}}`);
      mf.mathVirtualKeyboardPolicy = "auto";
      mf.smartFence = true;
      mf.addEventListener("input", () => {
        emitted.current = mf.value;
        handlers.current.onChange(mf.value);
      });
      mf.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          handlers.current.onSubmit?.();
        }
      });
      host.current.appendChild(mf);
      field.current = mf;
    });
    return () => {
      cancelled = true;
      field.current?.remove();
      field.current = null;
    };
    // the element is created once; later prop changes are applied below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const mf = field.current;
    if (mf && value !== emitted.current) {
      emitted.current = value;
      mf.value = value;
    }
  }, [value]);

  useEffect(() => {
    const mf = field.current;
    if (!mf) return;
    mf.toggleAttribute("aria-invalid", Boolean(invalid));
    if (invalid) mf.setAttribute("aria-invalid", "true");
    if (describedBy) mf.setAttribute("aria-describedby", describedBy);
    else mf.removeAttribute("aria-describedby");
    mf.readOnly = Boolean(disabled);
  });

  return <div ref={host} className="mathfield-host" data-invalid={invalid ? "true" : undefined} data-disabled={disabled ? "true" : undefined} />;
}
