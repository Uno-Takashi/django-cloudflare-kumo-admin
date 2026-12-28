import hashlib
import time

import pytest

from kumo_admin.domain._palettes import PALETTES
from kumo_admin.domain.colors import Hue, channels_of, hexadecimal, hue_of, layer, luminance, shade
from kumo_admin.domain.errors import ThemeError
from kumo_admin.domain.theme import STATUS, build_theme, css_color, css_version, render_css


def contrast(first, second):
    a, b = (luminance(channels_of(color)) for color in (first, second))
    return (max(a, b) + 0.05) / (min(a, b) + 0.05)


@pytest.mark.parametrize(
    ("value", "expected"),
    [
        ("#1e40af", "#1e40af"),
        ("oklch(62.3% 0.214 259.815)", "oklch(62.3% 0.214 259.815)"),
        ("rgb(1 2 3 / 50%)", "rgb(1 2 3 / 50%)"),
        ("168 85 247", "rgb(168 85 247)"),
        ("168, 85, 247", "rgb(168 85 247)"),
        ("var(--chart-1)", "var(--chart-1)"),
        (" rebeccapurple ", "rebeccapurple"),
    ],
)
def test_colours_are_accepted(value, expected):
    assert css_color(value) == expected


@pytest.mark.parametrize(
    "value",
    [
        "red;}body{display:none",
        "url(https://example.com)",
        "#12",
        "</style>",
        "",
        "expression(1)",
        "red;",
    ],
)
def test_anything_else_is_refused(value):
    with pytest.raises(ThemeError):
        css_color(value)


@pytest.mark.parametrize("start", ["hsl(", "oklch(", ""])
def test_a_long_text_is_refused_at_once(start):
    started = time.perf_counter()
    with pytest.raises(ThemeError):
        build_theme(**({"accent": start + "1" * 20_000} if start else {"radius": "1" * 20_000}))
    assert time.perf_counter() - started < 0.3


@pytest.mark.parametrize("value", ["hsl(.5 100% 50.5%)", "oklch(.6 0.2 29.)", "oklch(1.2.3 0 0)"])
def test_numbers_in_colours(value):
    if value.startswith("hsl"):
        assert build_theme(accent=value)
    else:
        with pytest.raises(ThemeError):
            build_theme(accent=value)


def test_no_settings_give_no_stylesheet():
    theme = build_theme()
    assert not theme
    assert render_css(theme) == ""


COLORS = [*sorted(PALETTES), "#ffff00", "#000000", "#ffffff", "#767676", "rgb(255 0 255)", "hsl(60 100% 25%)"]
# sRGB cannot show these.
COLORS += ["oklch(50% 0.25 190)", "oklch(53% 0.37 200)"]
BRAND, HOVER, LINK = "--color-kumo-brand", "--color-kumo-brand-hover", "--text-color-kumo-link"
# The grounds of links: a card, and a row under the pointer or with a mark
GROUNDS = {"light": ("#ffffff", "oklch(97% 0 0)"), "dark": ("oklch(17% 0 0)", "oklch(26.9% 0 0)")}


@pytest.mark.parametrize("accent", COLORS)
def test_text_is_readable_whatever_the_colour(accent):
    theme = build_theme(accent=accent)
    for mode, tokens in (("light", theme.light), ("dark", theme.dark)):
        assert contrast("#ffffff", tokens[BRAND]) >= 4.5
        assert contrast("#ffffff", tokens[HOVER]) >= 4.5
        assert tokens[HOVER] != tokens[BRAND]
        for ground in GROUNDS[mode]:
            assert contrast(tokens[LINK], ground) >= 4.5


@pytest.mark.parametrize("name", STATUS)
@pytest.mark.parametrize("color", COLORS)
def test_messages_are_readable_whatever_the_colour(color, name):
    theme = build_theme(colors={name: color})
    for mode, tokens in (("light", theme.light), ("dark", theme.dark)):
        assert contrast("#ffffff", tokens[f"--{name}-fill"]) >= 4.5
        mark = channels_of(tokens[f"--color-kumo-{name}"])
        assert "12%" in tokens[f"--color-kumo-{name}-tint"]
        for ground in GROUNDS[mode]:
            tinted = hexadecimal(layer(mark, 0.12, channels_of(ground)))
            assert contrast(tokens[f"--text-color-kumo-{name}"], ground) >= 4.5
            assert contrast(tokens[f"--text-color-kumo-{name}"], tinted) >= 4.5


@pytest.mark.parametrize("base", [name for name in COLORS if name != "#ffffff"])
def test_base_changes_the_hue_of_the_greys_and_not_their_lightness(base):
    theme, plain = build_theme(base=base), build_theme(base="#808080")
    for tokens, greys in ((theme.light, plain.light), (theme.dark, plain.dark)):
        assert tokens.keys() == greys.keys()
        for name, color in tokens.items():
            grey = channels_of(greys[name])
            assert luminance(channels_of(color)) == pytest.approx(luminance(grey), abs=0.02)
            assert hue_of(channels_of(color)).chroma < 0.03


def test_a_name_stands_for_a_scale():
    theme = build_theme(accent="emerald")
    dark_green = channels_of(PALETTES["emerald"]["700"])
    assert channels_of(theme.light[BRAND]) == pytest.approx(dark_green, abs=0.005)
    assert build_theme(accent=PALETTES["emerald"]) == theme
    assert build_theme(accent=" Emerald ") == theme


def test_a_colour_that_is_dark_enough_stays_as_it_is():
    assert build_theme(accent="#0f766e").light[BRAND] == "#0f766e"
    pale = build_theme(accent="#5eead4").light[BRAND]
    assert abs(hue_of(channels_of(pale)).angle - hue_of(channels_of("#5eead4")).angle) < 3


def test_own_colours():
    scale = build_theme(colors={"primary": {600: "10 20 30", "500": "#abcdef"}})
    assert scale.light[BRAND] == "#0a141e"
    theme = build_theme(colors={"primary": "#0f766e", "danger": "#b4003c"})
    assert theme.light[BRAND] == "#0f766e"
    assert theme.light["--danger-fill"] == theme.dark["--danger-fill"] == "#b4003c"
    # The name wins over the dictionary.
    assert build_theme(accent="teal", colors={"primary": "#b45309"}) == build_theme(accent="teal")


def test_base_and_accent_are_independent():
    both = build_theme(base="slate", accent="red")
    assert both.light == {**build_theme(base="slate").light, **build_theme(accent="red").light}


def test_grey_stays_grey():
    theme = build_theme(accent="#808080", base="#808080")
    for name, value in {**theme.light, **theme.dark}.items():
        assert hue_of(channels_of(value)).chroma < 0.002, name


def test_single_tokens_win():
    tokens = {"brand": "#111111", "text-subtle": "red", "--chart-1": "blue", "line": "#eee"}
    theme = build_theme(accent="blue", tokens={"light": tokens})
    assert theme.light[BRAND] == "#111111"
    assert theme.light["--text-color-kumo-subtle"] == "red"
    assert theme.light["--chart-1"] == "blue"
    assert theme.light["--color-kumo-line"] == "#eee"
    assert theme.dark == build_theme(accent="blue").dark


@pytest.mark.parametrize("level", [0, 4, 10, 40, 50, 80, 98, 100])
def test_a_shade_has_the_same_luminance_for_every_hue(level):
    wanted = luminance(shade(Hue(0, 0), level))
    for angle in range(0, 360, 30):
        assert luminance(shade(Hue(0.2, angle), level)) == pytest.approx(wanted, abs=0.006)


def test_stylesheet():
    tokens = {"light": {"brand": "#111111"}, "dark": {"brand": "#eeeeee"}}
    css = render_css(build_theme(tokens=tokens, radius="0"))
    assert css == (
        ":root{--radius-sm:calc(0px * 0.5);--radius-md:calc(0px * 0.75);"
        "--radius-lg:0px;--radius-xl:calc(0px * 1.5);}"
        ":root:not([data-mode=dark]){--color-kumo-brand:#111111;}:root[data-mode=dark]{--color-kumo-brand:#eeeeee;}"
    )
    # The same in every process, because one may answer for the page and another one for the stylesheet.
    assert css_version(css) == hashlib.sha256(css.encode()).hexdigest()[:12]
    assert css_version(css) != css_version("")


@pytest.mark.parametrize(
    "settings",
    [
        {"accent": "bleu"},
        {"accent": "color(srgb 1 0 0)"},
        {"accent": "oklch(0.5.1 0.1 20)"},
        {"colors": {"primary": {"50": "#ffffff"}}},
        {"colors": {"tertiary": "#b45309"}},
        {"base": "nope"},
        {"radius": "1rem;}"},
        {"tokens": {"light": {"bad name": "red"}}},
        {"tokens": {"light": {"x{}": "red"}}},
        {"tokens": {"light": {"x\n": "red"}}},
    ],
)
def test_mistakes_are_reported(settings):
    with pytest.raises(ThemeError):
        build_theme(**settings)


@pytest.mark.parametrize(
    ("same", "expected"),
    [
        # Red, green and blue of sRGB, with the contrast that WCAG gives them on white
        (["#ff0000", "#f00", "rgb(255, 0, 0)", "hsl(0 100% 50%)", "oklch(62.8% 0.2577 29.23)"], 4.0),
        (["#00ff00", "#0F0", "0 255 0", "hsl(120deg, 100%, 50%)", "oklch(86.64% 0.2948 142.5)"], 1.37),
        (["#0000ff", "#00f", "hsl(240 100% 50%)", "oklch(45.2% 0.3132 264.05)"], 8.59),
        (["#000", "oklch(0 0 none)"], 21),
    ],
)
def test_colours_in_every_notation(same, expected):
    for color in same:
        assert contrast(color, "#ffffff") == pytest.approx(expected, abs=0.02), color


def test_shades_are_computed_once():
    settings = {"base": "#446688", "colors": {"primary": "#0f766e", "danger": "#b45309"}}
    first = build_theme(**settings)
    before = shade.cache_info().misses
    assert build_theme(**settings) == first
    assert shade.cache_info().misses == before
