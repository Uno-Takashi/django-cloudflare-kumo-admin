"""What frontend/build.mjs puts into the package."""

import json
import re
from importlib.resources import files
from pathlib import Path

import pytest

from kumo_admin.adapters.icons import FALLBACK
from kumo_admin.domain.icons import icon_key
from kumo_admin.domain.labels import TONES

PACKAGE = files("kumo_admin")
STATIC = PACKAGE / "static/kumo_admin"


def icons():
    return json.loads((PACKAGE / "data/icons.json").read_text(encoding="utf-8"))


def stylesheet():
    return (STATIC / "css/kumo-admin.css").read_text(encoding="utf-8")


def test_stylesheet_has_the_rules_of_kumo_and_the_theme():
    css = stylesheet()
    assert "--color-kumo-brand:" in css
    assert "#changelist-form" in css
    # A project's own stylesheet is in no layer, so it wins without `!important`.
    layers = re.findall(r"[a-z]+", re.search(r"@layer ([a-z, ]*theme[a-z, ]*);", css)[1])
    assert layers == ["theme", "base", "kumo", "admin"]


def test_every_variable_has_a_value():
    css = stylesheet()
    given = set(re.findall(r"(--[\w-]+)\s*:", css)) | set(re.findall(r"@property (--[\w-]+)", css))
    # What a page or a script sets
    given |= {"--part", "--delay"}
    used = {name for name, fallback in re.findall(r"var\((--[\w-]+)\s*(,?)", css) if not fallback}
    assert "--color-kumo-brand" in used
    assert used - given == set()


def test_stylesheet_only_refers_to_files_of_the_package():
    links = set(re.findall(r"url\(([^)]*)\)", stylesheet()))
    assert "../fonts/inter-latin.woff2" in {link.strip("\"'") for link in links}
    for link in links:
        assert (STATIC / "css" / link.strip("\"'")).is_file(), link


def test_icons_are_drawings_and_nothing_else():
    found = icons()
    assert {"house", "caretdown", "shoppingcartfill", FALLBACK} <= found.keys()
    for name, svg in found.items():
        assert name == icon_key(name)
        assert set(re.findall(r"<(\w+)", svg)) <= {"path", "circle", "ellipse", "rect", "g"}, name
        assert not re.search(r"\b(?:style|class|on\w+|href)=", svg), name


@pytest.mark.parametrize(
    ("folder", "suffix", "pattern"),
    [
        (Path(str(PACKAGE)), "*.html", r'\{% icon "([^"]+)"'),
        (Path(str(PACKAGE)), "*.py", r'SearchResult\(.*"(\w+)"\)'),
    ],
)
def test_the_package_uses_only_icons_that_exist(folder, suffix, pattern):
    used = {name for path in folder.rglob(suffix) for name in re.findall(pattern, path.read_text("utf-8"))}
    assert used
    assert {name for name in used if icon_key(name) not in icons()} == set()


def test_scripts_do_not_refer_to_a_missing_source_map():
    assert "sourceMappingURL" not in (STATIC / "js/chart.umd.min.js").read_text(encoding="utf-8")


@pytest.mark.parametrize("tone", sorted({*TONES.values()} - {"default", "outline"}))
def test_every_colour_of_a_label_has_one_for_progress_bars(tone):
    assert re.search(rf"\[data-tone=\"?{tone}\"?\]", stylesheet())
