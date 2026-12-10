"""Turn the small TeX / plain-text maths subset used in lesson specs into SymPy.

Supported: integers and decimals (decimal comma as "," or "{,}", also "."),
+ - (also the Unicode minus), \\cdot, juxtaposition, ^ powers, \\sqrt{..},
√x, \\frac{..}{..}, \\tfrac, \\dfrac, \\pi / π, i (imaginary unit), degrees
(^\\circ or °, turned into radians), \\arctan(..), atan2(b, a), \\left( \\right),
and \\; \\, spacing.

Anything else (letters such as a, b, z, \\varphi, relations like >) raises
NotNumeric, so the caller can skip that part of an equation chain.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

import sympy as sp


class NotNumeric(ValueError):
    """The text is not a plain number expression."""


@dataclass
class Parsed:
    value: sp.Expr
    decimals: int  # most decimal places of any decimal literal (0 if none)
    has_degree: bool


_SPACING = re.compile(r"\\[;,:! ]|\\quad|\\qquad|~")


def _normalise(src: str) -> str:
    s = src.replace("{,}", ",").replace("−", "-").replace("·", "*")
    s = s.replace("\\left", "").replace("\\right", "")
    s = s.replace("\\tfrac", "\\frac").replace("\\dfrac", "\\frac")
    s = s.replace("\\operatorname{atan2}", "atan2").replace("\\mathrm{atan2}", "atan2")
    s = s.replace("\\cdot", "*").replace("\\times", "*")
    s = s.replace("^\\circ", "°").replace("^{\\circ}", "°").replace("\\degree", "°")
    s = _SPACING.sub(" ", s)
    return s.strip()


_TOKEN = re.compile(
    r"\s*(?:(?P<num>\d+(?:[.,]\d+)?)|(?P<cmd>\\[A-Za-z]+)|(?P<name>atan2)|(?P<sym>[-+*/^(){}°√π,i]))"
)


def _tokenise(s: str) -> list[tuple[str, str]]:
    pos = 0
    out: list[tuple[str, str]] = []
    while pos < len(s):
        if s[pos].isspace():
            pos += 1
            continue
        m = _TOKEN.match(s, pos)
        if not m or m.end() == pos:
            raise NotNumeric(f"unexpected {s[pos:pos + 8]!r}")
        kind = m.lastgroup or ""
        out.append((kind, m.group(kind)))
        pos = m.end()
    return out


class _Parser:
    def __init__(self, tokens: list[tuple[str, str]]):
        self.t = tokens
        self.i = 0
        self.decimals = 0
        self.has_degree = False

    def peek(self) -> tuple[str, str] | None:
        return self.t[self.i] if self.i < len(self.t) else None

    def take(self, value: str | None = None) -> tuple[str, str]:
        tok = self.peek()
        if tok is None or (value is not None and tok[1] != value):
            raise NotNumeric(f"expected {value!r}, got {tok!r}")
        self.i += 1
        return tok

    def parse(self) -> sp.Expr:
        e = self.expr()
        if self.peek() is not None:
            raise NotNumeric(f"trailing {self.peek()!r}")
        return e

    def expr(self) -> sp.Expr:
        sign = 1
        tok = self.peek()
        if tok and tok[1] in "+-" and tok[0] == "sym":
            self.take()
            sign = -1 if tok[1] == "-" else 1
        e = sign * self.term()
        while (tok := self.peek()) and tok[0] == "sym" and tok[1] in "+-":
            self.take()
            rhs = self.term()
            e = e + rhs if tok[1] == "+" else e - rhs
        return e

    def term(self) -> sp.Expr:
        e = self.power()
        while True:
            tok = self.peek()
            if tok is None:
                return e
            if tok[0] == "sym" and tok[1] in "*/":
                self.take()
                rhs = self.power()
                e = e * rhs if tok[1] == "*" else e / rhs
            elif self._starts_atom(tok):
                e = e * self.power()  # juxtaposition: 4i, 3\pi
            else:
                return e

    def _starts_atom(self, tok: tuple[str, str]) -> bool:
        kind, val = tok
        if kind in ("num", "name"):
            return True
        if kind == "cmd":
            return val in ("\\sqrt", "\\frac", "\\pi", "\\arctan")
        return val in ("(", "{", "√", "π", "i")

    def power(self) -> sp.Expr:
        base = self.atom()
        tok = self.peek()
        if tok and tok[1] == "^":
            self.take()
            exp = self.group_or_atom()
            base = base**exp
        tok = self.peek()
        if tok and tok[1] == "°":
            self.take()
            self.has_degree = True
            base = base * sp.pi / 180
        return base

    def group_or_atom(self) -> sp.Expr:
        tok = self.peek()
        if tok and tok[1] == "{":
            self.take()
            e = self.expr()
            self.take("}")
            return e
        if tok and tok[0] == "num":
            # ^23 in TeX means ^2 followed by 3; specs always brace longer powers
            self.take()
            if len(tok[1]) > 1:
                raise NotNumeric("unbraced multi-digit exponent")
            return sp.Integer(tok[1])
        return self.atom()

    def atom(self) -> sp.Expr:
        tok = self.peek()
        if tok is None:
            raise NotNumeric("unexpected end")
        kind, val = tok
        if kind == "num":
            self.take()
            if "," in val or "." in val:
                whole, frac = re.split(r"[.,]", val)
                self.decimals = max(self.decimals, len(frac))
                return sp.Rational(int(whole + frac), 10 ** len(frac))
            return sp.Integer(val)
        if val in ("(", "{"):
            self.take()
            e = self.expr()
            self.take(")" if val == "(" else "}")
            return e
        if val in ("\\pi", "π"):
            self.take()
            return sp.pi
        if val == "i":
            self.take()
            return sp.I
        if val in ("\\sqrt", "√"):
            self.take()
            return sp.sqrt(self.group_or_atom())
        if val == "\\frac":
            self.take()
            num = self.group_or_atom()
            den = self.group_or_atom()
            return num / den
        if val == "\\arctan":
            self.take()
            return sp.atan(self.paren_arg())
        if val == "atan2":
            self.take()
            self.take("(")
            y = self.expr()
            self.take(",")
            x = self.expr()
            self.take(")")
            return sp.atan2(y, x)
        raise NotNumeric(f"not numeric: {val!r}")

    def paren_arg(self) -> sp.Expr:
        self.take("(")
        e = self.expr()
        self.take(")")
        return e


def parse(src: str) -> Parsed:
    """Parse a number expression. Degrees become radians."""
    s = _normalise(src)
    if not s:
        raise NotNumeric("empty")
    p = _Parser(_tokenise(s))
    value = p.parse()
    return Parsed(sp.nsimplify(value) if value.is_Float else value, p.decimals, p.has_degree)


_RELATION = re.compile(r"\\approx|≈|=")


def split_chain(src: str) -> list[tuple[str, str]]:
    """Split "A = B \\approx C" into [("", A), ("=", B), ("≈", C)]."""
    parts: list[tuple[str, str]] = []
    last = 0
    rel = ""
    for m in _RELATION.finditer(src):
        parts.append((rel, src[last:m.start()]))
        rel = "≈" if m.group(0) in ("\\approx", "≈") else "="
        last = m.end()
    parts.append((rel, src[last:]))
    return parts
