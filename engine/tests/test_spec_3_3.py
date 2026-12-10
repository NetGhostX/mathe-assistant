"""SymPy check of lesson 3.3. A failing test means the lesson must not ship."""

import copy

import pytest

from mathe_engine import lab_grid, spec_check, texmath

SLUG = "3-3-betrag-und-argument"


@pytest.fixture(scope="module")
def spec():
    return spec_check.load(SLUG)


def test_whole_spec_passes(spec):
    result = spec_check.check_spec(spec)
    assert result["errors"] == []
    assert result["facts"] >= 20
    assert result["comparisons"] >= 10


def test_main_example_values(spec):
    f = spec["facts"]
    assert spec_check.sym(f["main.abs"]["expr"]) == 5
    assert f["main.arg_deg"]["approx"] == "53,13"
    assert f["main.arg_rad"]["approx"] == "0,927"


def test_self_check_values(spec):
    f = spec["facts"]
    assert spec_check.equal(spec_check.sym(f["ex.abs"]["expr"]), texmath.parse("\\sqrt{2}").value)
    assert spec_check.sym(f["ex.arg_deg"]["expr"]) == 135
    assert spec_check.sym(f["ex.arctan_deg"]["expr"]) == -45


def test_video_chapters_add_up(spec):
    chapters = spec["video"]["chapters"]
    assert [c["title"] for c in chapters] == [
        "Die Frage",
        "Die komplexe Ebene",
        "Betrag und Richtung",
        "Wann du es einsetzt",
        "Rechenbeispiel",
    ]
    assert spec_check.check_video(spec) == []


def test_lab_grid_file_matches_sympy():
    assert lab_grid.OUT.read_text(encoding="utf-8") == lab_grid.render(), (
        "content/checks/lab-grid.json is out of date: run uv run python -m mathe_engine.lab_grid"
    )


# --- the checker must catch planted errors -------------------------------------------


def broken(spec, mutate):
    bad = copy.deepcopy(spec)
    mutate(bad)
    return spec_check.check_spec(bad)["errors"]


def test_catches_wrong_exact_fact(spec):
    assert broken(spec, lambda s: s["facts"]["main.abs"].update(exact="6", tex="6", text="6"))


def test_catches_wrong_rounding(spec):
    assert broken(spec, lambda s: s["facts"]["main.arg_deg"].update(approx="53,14"))


def test_catches_wrong_tex_form(spec):
    assert broken(spec, lambda s: s["facts"]["ex.abs"].update(tex="\\sqrt{3}"))


def test_catches_wrong_step(spec):
    def mutate(s):
        s["notes"]["steps"][1]["tex"] = "a^2 + b^2 = 3^2 + 4^2 = 9 + 15 = 24"

    assert broken(spec, mutate)


def test_catches_wrong_approx_step(spec):
    def mutate(s):
        s["notes"]["steps"][4]["tex"] = "\\varphi = \\operatorname{atan2}(4, 3) \\approx 54{,}13^\\circ"

    assert broken(spec, mutate)


def test_catches_chapters_not_adding_up(spec):
    assert broken(spec, lambda s: s["video"].update(totalSeconds=380))


def test_catches_unknown_placeholder(spec):
    assert broken(spec, lambda s: s["notes"].update(intro="{{main.nope}}"))


def test_catches_mistake_equal_to_answer(spec):
    def mutate(s):
        s["exercises"][0]["fields"][1]["mistakes"][0]["value"] = "ex.arg_deg"

    assert broken(spec, mutate)


def test_catches_wrong_answer_fact(spec):
    def mutate(s):
        s["exercises"][0]["fields"][0]["answer"] = "ex.sumsq"

    assert broken(spec, mutate)


@pytest.mark.parametrize(
    "src, value",
    [
        ("1{,}414", "707/500"),
        ("\\frac{3\\pi}{4}", "3*pi/4"),
        ("135^\\circ", "3*pi/4"),
        ("√2", "sqrt(2)"),
        ("−7", "-7"),
        ("\\sqrt{9 - 16}", "sqrt(7)*I"),
    ],
)
def test_texmath_reads(src, value):
    assert spec_check.equal(texmath.parse(src).value, spec_check.sym(value))


def test_chapter_starts(spec):
    assert spec_check.chapter_starts(spec) == [0, 48, 130, 220, 312]


def test_catches_caption_after_chapter_end(spec):
    def mutate(s):
        s["video"]["chapters"][0]["narration"][-1]["at"] = 50

    assert broken(spec, mutate)
