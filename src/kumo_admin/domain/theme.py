"""From theme settings to Kumo's variables and the stylesheet that sets them."""

import hashlib
import re
from collections.abc import Mapping
from dataclasses import dataclass, field

from .colors import NUMBER
from .errors import ThemeError
from .palette import accent_tokens, neutral_tokens, scale_of, status_tokens

_TOKEN = re.compile(r"(?:--)?[a-z][a-z0-9-]*\Z", re.IGNORECASE)
_FUNCTION_COLOR = re.compile(
    r"(?:oklch|oklab|lch|lab|hsl|hsla|hwb|rgb|rgba|color)\([a-z0-9.,%/+\s-]+\)\Z", re.IGNORECASE
)
_HEX_COLOR = re.compile(r"#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\Z", re.IGNORECASE)
_CHANNELS = re.compile(r"\d{1,3}[\s,]+\d{1,3}[\s,]+\d{1,3}\Z")
_REFERENCE = re.compile(r"var\(--[a-z0-9-]+\)\Z", re.IGNORECASE)
_NAME = re.compile(r"[a-z]+\Z", re.IGNORECASE)
_LENGTH = re.compile(rf"(?:0|{NUMBER}(?:px|rem|em))\Z")

STATUS = ("danger", "warning", "info", "success")
COLORS = ("primary", "base", *STATUS)
# How the corners of the other sizes follow from the usual ones
_RADII = {"sm": 0.5, "md": 0.75, "lg": 1, "xl": 1.5}


@dataclass(frozen=True, slots=True)
class Theme:
    light: Mapping[str, str] = field(default_factory=dict)
    dark: Mapping[str, str] = field(default_factory=dict)
    radius: str | None = None

    def __bool__(self) -> bool:
        return bool(self.light or self.dark or self.radius)


def css_color(value: object) -> str:
    """A colour that is safe to write into a stylesheet. `R G B` channels are accepted as well."""
    text = str(value).strip()
    if _CHANNELS.match(text):
        return f"rgb({' '.join(re.split(r'[ ,]+', text))})"
    if any(p.match(text) for p in (_FUNCTION_COLOR, _HEX_COLOR, _REFERENCE, _NAME)):
        return text
    raise ThemeError(f"{text!r} is not a CSS colour.")


def build_theme(
    *,
    accent: object = None,
    base: object = None,
    colors: Mapping[str, object] | None = None,
    tokens: Mapping[str, Mapping[str, object]] | None = None,
    radius: str | None = None,
) -> Theme:
    """Combine the settings. `accent` and `base` win over `colors`, and single tokens over everything."""
    given = {name: value for name, value in (colors or {}).items() if value}
    if unknown := sorted(set(given) - set(COLORS)):
        raise ThemeError(f"{unknown[0]!r} is not one of the colours {', '.join(COLORS)}.")
    given.update({name: value for name, value in (("primary", accent), ("base", base)) if value})
    light: dict[str, str] = {}
    dark: dict[str, str] = {}
    for name, value in given.items():
        scale = scale_of(value)
        if name == "primary":
            found = accent_tokens(scale)
        elif name == "base":
            found = neutral_tokens(scale)
        else:
            found = status_tokens(name, scale)
        light.update(found[0])
        dark.update(found[1])
    single = tokens or {}
    if unknown := sorted(set(single) - {"light", "dark"}):
        raise ThemeError(f"TOKENS has the modes 'light' and 'dark', not {unknown[0]!r}.")
    return Theme(
        light={**light, **_clean_tokens(single.get("light"))},
        dark={**dark, **_clean_tokens(single.get("dark"))},
        radius=None if radius is None else _clean_length(radius),
    )


def _clean_tokens(tokens: Mapping[str, object] | None) -> dict[str, str]:
    return {_variable(name): css_color(value) for name, value in (tokens or {}).items()}


def _variable(name: str) -> str:
    """`brand` or `text-subtle` as in Kumo's classes, or the name of a variable with its two dashes."""
    if not _TOKEN.match(name):
        raise ThemeError(f"{name!r} is not a token name.")
    if name.startswith("--"):
        return name
    if name.startswith("text-"):
        return f"--text-color-kumo-{name.removeprefix('text-')}"
    return f"--color-kumo-{name}"


def _clean_length(value: object) -> str:
    length = str(value).strip()
    if not _LENGTH.match(length):
        raise ThemeError(f"BORDER_RADIUS must be a length such as '0.5rem', not {length!r}.")
    # A bare 0 is no length in `calc()`.
    return "0px" if length == "0" else length


def render_css(theme: Theme) -> str:
    """The stylesheet for a theme. A token for one mode only keeps Kumo's value in the other."""

    def block(selector: str, declarations: Mapping[str, str]) -> str:
        body = "".join(f"{name}:{value};" for name, value in declarations.items())
        return f"{selector}{{{body}}}" if body else ""

    radii = {
        f"--radius-{size}": theme.radius if factor == 1 else f"calc({theme.radius} * {factor})"
        for size, factor in _RADII.items()
        if theme.radius
    }
    return (
        block(":root", radii)
        + block(":root:not([data-mode=dark])", theme.light)
        + block(":root[data-mode=dark]", theme.dark)
    )


def css_version(css: str) -> str:
    """A short name for the content, so that browsers can cache it for ever."""
    return hashlib.sha256(css.encode()).hexdigest()[:12]
