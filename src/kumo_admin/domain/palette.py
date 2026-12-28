"""Kumo's variables from other colours: buttons, links and marks from one scale, the greys from another.

Text has a contrast of at least 4.5: white on a button, and links and messages on their grounds.
"""

import re
from collections.abc import Mapping

from ._palettes import NEUTRALS, PALETTES
from .colors import (
    WHITE,
    Channels,
    channels_of,
    contrast,
    hexadecimal,
    hue_of,
    layer,
    luminance,
    shade,
    tone_of,
)
from .errors import ThemeError

Tokens = dict[str, str]
Scale = Mapping[str, str]

READABLE = 4.5
_STEPS = ("600", "700", "800", "900", "950", "500", "400", "300", "200", "100", "50")
_NAME = re.compile(r"[a-z][a-z _-]*\Z", re.IGNORECASE)
# The darkest ground of a text on a light page, and the lightest one on a dark page
_GROUNDS = (channels_of(f"oklch({NEUTRALS['color-kumo-tint'][0]}% 0 0)"), channels_of("oklch(26.9% 0 0)"))
_TINT = 0.12


def scale_of(value: object) -> Scale:
    """A scale by its name, one of the project's own, or a single colour as step 600."""
    if isinstance(value, Mapping):
        scale = {str(step): str(text) for step, text in value.items()}
        if not any(step in scale for step in ("500", "600", "700", "800")):
            raise ThemeError("A scale needs one of the steps 500, 600, 700 and 800.")
        return scale
    text = str(value).strip()
    if not _NAME.match(text):
        return {"600": text}
    try:
        return PALETTES[re.sub(r"[ _-]", "", text).lower()]
    except KeyError:
        raise ThemeError(f"{text!r} is not a known colour. Known: {', '.join(sorted(PALETTES))}.") from None


def _readable(scale: Scale, ground: Channels, *steps: str) -> Channels:
    """The first of the steps that can be read on this ground, or a shade of the last one that can."""
    found = [channels_of(scale[step]) for step in steps if step in scale]
    for color in found:
        if contrast(color, ground) >= READABLE:
            return color
    color = found[-1] if found else _middle(scale)
    hue, tone = hue_of(color), tone_of(color)
    towards = -1 if tone_of(ground) > 50 else 1
    # A little more, because the colour is rounded when it is written.
    while contrast(shade(hue, tone), ground) < READABLE + 0.05:
        tone += towards
    return shade(hue, tone)


def _middle(scale: Scale) -> Channels:
    return channels_of(scale[next(step for step in _STEPS if step in scale)])


def _under_the_pointer(color: Channels) -> Channels:
    tone = tone_of(color)
    # Nothing is darker than black.
    return shade(hue_of(color), tone - 8 if tone > 8 else tone + 8)


def _links(scale: Scale, grounds: tuple[Channels, Channels] = _GROUNDS) -> tuple[str, str]:
    light, dark = grounds
    return (
        hexadecimal(_readable(scale, light, "800", "900", "700", "600")),
        hexadecimal(_readable(scale, dark, "400", "300", "200")),
    )


def accent_tokens(scale: Scale) -> tuple[Tokens, Tokens]:
    """What is Cloudflare's blue and orange otherwise."""
    button = _readable(scale, WHITE, "600", "700", "800")
    hover = next(
        (
            color
            for color in (channels_of(scale[step]) for step in ("700", "800", "900") if step in scale)
            if tone_of(color) < tone_of(button) - 3
        ),
        _under_the_pointer(button),
    )
    shared = {
        "--color-kumo-brand": hexadecimal(button),
        "--color-kumo-brand-hover": hexadecimal(hover),
    }
    light, dark = _links(scale)
    return (
        {**shared, "--text-color-kumo-link": light, "--text-color-kumo-brand": light},
        {**shared, "--text-color-kumo-link": dark, "--text-color-kumo-brand": dark},
    )


def status_tokens(name: str, scale: Scale) -> tuple[Tokens, Tokens]:
    """A mark, a button, a text and the ground of a message in one of the four colours with a meaning."""
    mark = channels_of(scale["500"]) if "500" in scale else _middle(scale)
    shared = {
        f"--color-kumo-{name}": hexadecimal(mark),
        f"--{name}-fill": hexadecimal(_readable(scale, WHITE, "600", "700", "800")),
        f"--color-kumo-{name}-tint": f"color-mix(in oklab, {hexadecimal(mark)} {_TINT:.0%}, transparent)",
    }
    # The text of a message stands on this tint, the text below a field on the page.
    light, dark = _GROUNDS
    grounds = (
        min(light, layer(mark, _TINT, light), key=luminance),
        max(dark, layer(mark, _TINT, dark), key=luminance),
    )
    return tuple({**shared, f"--text-color-kumo-{name}": text} for text in _links(scale, grounds))  # type: ignore[return-value]


def neutral_tokens(scale: Scale) -> tuple[Tokens, Tokens]:
    """Kumo's greys with a trace of a colour. Their lightness stays, and so does the contrast."""
    hue = hue_of(_middle(scale))
    chroma = min(hue.chroma, 0.025)

    def tinted(lightness: float) -> str:
        # Next to white there is no room for a colour.
        amount = chroma * min((100 - lightness) / 8, 1)
        return hexadecimal(channels_of(f"oklch({lightness}% {amount:.4f} {hue.angle:.2f})"))

    return tuple(  # type: ignore[return-value]
        {f"--{name}": tinted(pair[mode]) for name, pair in NEUTRALS.items() if pair[mode] is not None}
        for mode in (0, 1)
    )
