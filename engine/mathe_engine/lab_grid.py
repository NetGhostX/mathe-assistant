"""Expected lab readouts for every whole-number point of the lab, computed by SymPy.

The web lab computes the same values in TypeScript; a Vitest test compares
them with content/checks/lab-grid.json, and a pytest test makes sure that file
is exactly what SymPy gives. Run `uv run python -m mathe_engine.lab_grid` to
write the file again after changing the lab range.
"""

from __future__ import annotations

import json
from typing import Any

import sympy as sp

from .spec_check import ROOT, load, round_half_up

OUT = ROOT / "content" / "checks" / "lab-grid.json"


def quadrant(a: int, b: int) -> str:
    if a == 0 and b == 0:
        return "ursprung"
    if b == 0:
        return "re-positiv" if a > 0 else "re-negativ"
    if a == 0:
        return "im-positiv" if b > 0 else "im-negativ"
    if a > 0:
        return "I" if b > 0 else "IV"
    return "II" if b > 0 else "III"


def point(a: int, b: int) -> dict[str, Any]:
    r = sp.sqrt(a * a + b * b)
    coeff, radicand = r.as_coeff_Mul()
    if radicand == 1:
        k, m = int(coeff), 1
    else:
        k, m = int(coeff), int(radicand**2)
    entry: dict[str, Any] = {
        "a": a,
        "b": b,
        "absSquared": a * a + b * b,
        "absFactor": k,
        "absRadicand": m,
        "absApprox": round_half_up(r, 3),
        "quadrant": quadrant(a, b),
        "argDeg": None,
        "argRad": None,
        "arctanDeg": None,
    }
    if (a, b) != (0, 0):
        phi = sp.atan2(b, a)
        entry["argDeg"] = round_half_up(phi * 180 / sp.pi, 2)
        entry["argRad"] = round_half_up(phi, 3)
    if a != 0:
        entry["arctanDeg"] = round_half_up(sp.atan(sp.Rational(b, a)) * 180 / sp.pi, 2)
    return entry


def grid(limit: int) -> list[dict[str, Any]]:
    return [point(a, b) for a in range(-limit, limit + 1) for b in range(-limit, limit + 1)]


def build() -> dict[str, Any]:
    limit = load("3-3-betrag-und-argument")["lab"]["range"]
    return {"range": limit, "points": grid(limit)}


def render() -> str:
    return json.dumps(build(), ensure_ascii=False, indent=1) + "\n"


if __name__ == "__main__":
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(render(), encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)}")
