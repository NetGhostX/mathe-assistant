"""SymPy check of a lesson spec.

Every check returns a list of problems (empty = fine). `check_spec` runs all
of them. The rules:

1. facts: each fact's expr equals its exact value (and its tex and text forms),
   or rounds to its stated approx value.
2. every {{placeholder}} names a fact.
3. every maths string (fields named tex, and $...$ inside text) is read as a
   chain "A = B ≈ C". Each neighbour pair that is plain numbers must agree:
   exactly for "=", to the stated decimals for "≈".
4. formulas with a sympy form give the checked fact for the main example.
5. video: chapter lengths add up to totalSeconds, caption times stay inside
   their chapter.
6. lab and exercises: values in range, answers and mistakes differ.
"""

from __future__ import annotations

import json
import re
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path
from typing import Any, Iterator

import sympy as sp

from . import texmath

ROOT = Path(__file__).resolve().parents[2]
LESSONS = ROOT / "content" / "lessons"

_PLACEHOLDER = re.compile(r"\{\{\s*([\w.]+)\s*\}\}")
_INLINE_MATH = re.compile(r"\$([^$]+)\$")

SYMPY_LOCALS: dict[str, Any] = {
    "deg": lambda x: x * 180 / sp.pi,
    "atan2": sp.atan2,
    "atan": sp.atan,
    "sqrt": sp.sqrt,
    "Abs": sp.Abs,
    "I": sp.I,
    "pi": sp.pi,
    "a": sp.Symbol("a", real=True),
    "b": sp.Symbol("b", real=True),
}


def load(slug: str) -> dict[str, Any]:
    return json.loads((LESSONS / f"{slug}.json").read_text(encoding="utf-8"))


def sym(src: str) -> sp.Expr:
    return sp.sympify(src, locals=SYMPY_LOCALS)


def round_half_up(value: sp.Expr, decimals: int) -> str:
    """Round like a person does (0,5 goes up) and write a decimal comma."""
    d = Decimal(str(sp.N(value, 30)))
    q = d.quantize(Decimal(1).scaleb(-decimals), rounding=ROUND_HALF_UP)
    return str(q).replace(".", ",")


def is_degree_fact(fact: dict[str, Any]) -> bool:
    return str(fact.get("expr", "")).startswith("deg(")


def equal(x: sp.Expr, y: sp.Expr) -> bool:
    diff = sp.simplify(sp.expand_complex(x - y))
    if diff == 0:
        return True
    return bool(abs(complex(sp.N(diff, 40))) < 1e-25)


# ---------------------------------------------------------------- facts


def check_facts(spec: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    for key, fact in spec["facts"].items():
        expr = sym(fact["expr"])
        if "exact" in fact:
            exact = sym(fact["exact"])
            if not equal(expr, exact):
                errors.append(f"fact {key}: {fact['expr']} = {sp.simplify(expr)}, not {fact['exact']}")
                continue
            scale = sp.pi / 180 if is_degree_fact(fact) else 1
            for form in ("tex", "text"):
                if form not in fact:
                    errors.append(f"fact {key}: exact fact needs a {form} form")
                    continue
                try:
                    shown = texmath.parse(fact[form])
                except texmath.NotNumeric as e:
                    errors.append(f"fact {key}: cannot read {form} {fact[form]!r} ({e})")
                    continue
                if is_degree_fact(fact) and not shown.has_degree:
                    errors.append(f"fact {key}: {form} {fact[form]!r} must show the degree sign")
                if not equal(shown.value, exact * scale):
                    errors.append(f"fact {key}: {form} {fact[form]!r} is not {fact['exact']}")
        elif "approx" in fact:
            approx = fact["approx"]
            if "," not in approx:
                errors.append(f"fact {key}: approx {approx!r} needs a decimal comma")
                continue
            decimals = len(approx.split(",")[1])
            rounded = round_half_up(expr, decimals)
            if rounded != approx:
                errors.append(f"fact {key}: {fact['expr']} rounds to {rounded}, not {approx}")
        else:
            errors.append(f"fact {key}: needs exact or approx")
    return errors


def fact_tex(fact: dict[str, Any]) -> str:
    if "tex" in fact:
        return fact["tex"]
    return fact["approx"].replace(",", "{,}")


def fact_text(fact: dict[str, Any]) -> str:
    if "text" in fact:
        return fact["text"]
    return fact["approx"]


# ---------------------------------------------------------------- strings


def walk_strings(node: Any, path: str = "") -> Iterator[tuple[str, str]]:
    if isinstance(node, str):
        yield path, node
    elif isinstance(node, dict):
        for k, v in node.items():
            if path == "" and k == "facts":
                continue
            yield from walk_strings(v, f"{path}.{k}" if path else k)
    elif isinstance(node, list):
        for i, v in enumerate(node):
            yield from walk_strings(v, f"{path}[{i}]")


def check_placeholders(spec: dict[str, Any]) -> list[str]:
    errors = []
    for path, s in walk_strings(spec):
        for name in _PLACEHOLDER.findall(s):
            if name not in spec["facts"]:
                errors.append(f"{path}: unknown fact {{{{{name}}}}}")
    return errors


def resolve(spec: dict[str, Any], s: str, in_math: bool) -> str:
    def sub(m: re.Match[str]) -> str:
        fact = spec["facts"][m.group(1)]
        return fact_tex(fact) if in_math else fact_text(fact)

    return _PLACEHOLDER.sub(sub, s)


def maths_strings(spec: dict[str, Any]) -> Iterator[tuple[str, str]]:
    """All TeX in the spec, with placeholders filled in."""
    for path, s in walk_strings(spec):
        if path.endswith(".tex"):
            yield path, resolve(spec, s, in_math=True)
        else:
            for m in _INLINE_MATH.finditer(s):
                yield path, resolve(spec, m.group(1), in_math=True)


def check_chain(src: str) -> tuple[int, list[str]]:
    """Return (number of numeric comparisons made, problems)."""
    parsed: list[tuple[str, texmath.Parsed | None]] = []
    for rel, part in texmath.split_chain(src):
        try:
            parsed.append((rel, texmath.parse(part)))
        except texmath.NotNumeric:
            parsed.append((rel, None))
    compared = 0
    errors = []
    for (_, left), (rel, right) in zip(parsed, parsed[1:]):
        if left is None or right is None:
            continue
        compared += 1
        if rel == "=":
            if not equal(left.value, right.value):
                errors.append(f"{src!r}: {sp.N(left.value, 8)} ≠ {sp.N(right.value, 8)}")
        else:
            # tolerance: half a unit of the last stated decimal, in the side's own unit
            tol = 0.0
            for side in (left, right):
                if side.decimals:
                    t = 0.5 * 10 ** (-side.decimals)
                    if side.has_degree:
                        t *= float(sp.pi) / 180
                    tol = max(tol, t)
            gap = abs(complex(sp.N(left.value - right.value, 30)))
            if gap > tol + 1e-12:
                errors.append(f"{src!r}: {sp.N(left.value, 8)} is not ≈ {sp.N(right.value, 8)}")
    return compared, errors


def check_maths(spec: dict[str, Any]) -> tuple[int, list[str]]:
    total = 0
    errors = []
    for path, src in maths_strings(spec):
        n, errs = check_chain(src)
        total += n
        errors += [f"{path}: {e}" for e in errs]
    return total, errors


# ---------------------------------------------------------------- formulas


def check_formulas(spec: dict[str, Any]) -> list[str]:
    errors = []
    a = sym(spec["facts"]["main.a"]["expr"])
    b = sym(spec["facts"]["main.b"]["expr"])
    for f in spec["notes"]["formulas"]:
        if "sympy" not in f:
            continue
        value = sym(f["sympy"]).subs({SYMPY_LOCALS["a"]: a, SYMPY_LOCALS["b"]: b})
        target = sym(spec["facts"][f["checks"]]["expr"])
        if not equal(value, target):
            errors.append(f"formula {f['label']}: gives {value} for the main example, not {target}")
    return errors


# ---------------------------------------------------------------- video


def chapter_starts(spec: dict[str, Any]) -> list[int]:
    starts, t = [], 0
    for c in spec["video"]["chapters"]:
        starts.append(t)
        t += c["seconds"]
    return starts


def check_video(spec: dict[str, Any]) -> list[str]:
    errors = []
    video = spec["video"]
    chapters = video["chapters"]
    total = video["totalSeconds"]
    lengths = [c["seconds"] for c in chapters]
    if any(length <= 0 for length in lengths):
        errors.append(f"video: every chapter needs a length above 0, got {lengths}")
    if sum(lengths) != total:
        errors.append(f"video: chapter lengths add up to {sum(lengths)}, not {total}")
    for c in chapters:
        times = [line["at"] for line in c["narration"]]
        if times[0] != 0 or times != sorted(set(times)) or times[-1] >= c["seconds"]:
            errors.append(f"video: captions of {c['id']} must start at 0, rise, and end before {c['seconds']}s")
        board = [line["at"] for line in c.get("board", [])]
        if board != sorted(board) or any(t >= c["seconds"] for t in board):
            errors.append(f"video: board lines of {c['id']} must rise and end before {c['seconds']}s")
    return errors


# ---------------------------------------------------------------- lab and exercises


def check_lab(spec: dict[str, Any]) -> list[str]:
    lab = spec["lab"]
    r = lab["range"]
    errors = []
    points = [lab["start"], *lab["presets"]]
    for p in points:
        if not (-r <= p["a"] <= r and -r <= p["b"] <= r):
            errors.append(f"lab: point {p} is outside −{r} … {r}")
    keys = [(p["a"], p["b"]) for p in lab["presets"]]
    if len(set(keys)) != len(keys):
        errors.append("lab: presets repeat")
    main = (int(sym(spec["facts"]["main.a"]["expr"])), int(sym(spec["facts"]["main.b"]["expr"])))
    if (lab["start"]["a"], lab["start"]["b"]) != main:
        errors.append("lab: start point must be the main example")
    return errors


def fact_value(spec: dict[str, Any], key: str) -> tuple[sp.Expr, bool]:
    fact = spec["facts"][key]
    return sym(fact["expr"]), is_degree_fact(fact)


def check_exercises(spec: dict[str, Any]) -> list[str]:
    errors = []
    for ex in spec["exercises"]:
        z = sp.Integer(ex["z"]["a"]) + sp.I * ex["z"]["b"]
        if not equal(z, sym(spec["facts"]["ex.z"]["expr"])):
            errors.append(f"exercise {ex['id']}: z does not match fact ex.z")
        for field in ex["fields"]:
            answer, answer_deg = fact_value(spec, field["answer"])
            if field["kind"] == "angle" and not answer_deg:
                errors.append(f"exercise {ex['id']}.{field['id']}: angle answer must be a degree fact")
            if field["id"] == "abs" and not equal(answer, sp.Abs(z)):
                errors.append(f"exercise {ex['id']}.abs: answer is not |z|")
            if field["id"] == "arg" and not equal(answer * sp.pi / 180, sp.atan2(sp.im(z), sp.re(z))):
                errors.append(f"exercise {ex['id']}.arg: answer is not atan2(b, a)")
            for mistake in field["mistakes"]:
                wrong, _ = fact_value(spec, mistake["value"])
                same = equal(wrong, answer)
                if field["kind"] == "angle":
                    same = same or equal(sp.Mod(wrong - answer, 360), 0)
                if same:
                    errors.append(f"exercise {ex['id']}.{field['id']}: mistake {mistake['value']} equals the answer")
    return errors


# ---------------------------------------------------------------- all


def check_spec(spec: dict[str, Any]) -> dict[str, Any]:
    compared, maths_errors = check_maths(spec)
    errors = (
        check_facts(spec)
        + check_placeholders(spec)
        + maths_errors
        + check_formulas(spec)
        + check_video(spec)
        + check_lab(spec)
        + check_exercises(spec)
    )
    return {"facts": len(spec["facts"]), "comparisons": compared, "errors": errors}


if __name__ == "__main__":
    import sys

    slug = sys.argv[1] if len(sys.argv) > 1 else "3-3-betrag-und-argument"
    result = check_spec(load(slug))
    print(f"{slug}: {result['facts']} facts, {result['comparisons']} equation steps checked")
    for e in result["errors"]:
        print("  FEHLER", e)
    sys.exit(1 if result["errors"] else 0)
