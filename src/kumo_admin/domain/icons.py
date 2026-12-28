"""Names of icons."""

import re

_SEPARATORS = re.compile(r"[\s_-]+")


def icon_key(name: str) -> str:
    """One spelling for `BookOpen`, `book_open` and `book-open`."""
    return _SEPARATORS.sub("", name).lower()
