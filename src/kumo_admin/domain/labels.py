"""Names of colours and buttons in options and settings, and how the theme writes them."""

from collections.abc import Mapping
from typing import NamedTuple

TONES = {
    "success": "success",
    "info": "info",
    "warning": "warning",
    "danger": "danger",
    "destructive": "danger",
    "error": "danger",
    "primary": "primary",
    "secondary": "secondary",
    "default": "default",
    "outline": "outline",
}
DEFAULT_TONE = "default"

# For buttons, where the default is a white one with a ring.
BUTTONS = {
    **TONES,
    "default": "outline",
    "secondary": "outline",
    "ghost": "ghost",
    "link": "link",
    "secondary-destructive": "outline-danger",
}
SIZES = {
    "sm": "small",
    "small": "small",
    "lg": "large",
    "large": "large",
    "icon": "icon-button",
    "icon-sm": "icon-button small",
    "icon-lg": "icon-button large",
}


class Look(NamedTuple):
    """Classes for the shape of an element, and `data-variant` for its colour."""

    css_class: str = ""
    variant: str = ""


def tone(name: str | None) -> str:
    return TONES.get(str(name).lower(), DEFAULT_TONE) if name else DEFAULT_TONE


def label_look(name: str | None) -> Look:
    found = tone(name)
    return Look("chip", "" if found == DEFAULT_TONE else found)


def button_variant(name: str | None) -> str:
    return BUTTONS.get(str(name).lower(), "primary")


# Without a class a button is the emphasised one, in the colour of the brand.
_LOOKS = {
    "primary": Look(),
    "outline": Look("outlined"),
    "outline-danger": Look("outlined", "danger"),
    "ghost": Look("text"),
    "link": Look("link"),
}


def button_look(name: str | None, size: str | None = None) -> Look:
    variant = button_variant(name)
    look, extent = _LOOKS.get(variant, Look("", variant)), SIZES.get(str(size), "")
    shape = "" if "icon-button" in extent else look.css_class
    return Look(" ".join(part for part in (shape, extent) if part), look.variant)


def label_tone(value: object, label: object) -> str:
    """The tone for `value`, given the `label` argument of the display decorator.

    A mapping gives a tone per value, a string gives one tone for all, and `True` means the default.
    """
    if isinstance(label, Mapping):
        return tone(label.get(value))
    if isinstance(label, str):
        return tone(label)
    return DEFAULT_TONE
