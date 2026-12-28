"""Pictures of the theme's parts beside those of Kumo's components.

`frontend/kumo/looks.mjs` writes the two pages.
"""

from io import BytesIO
from pathlib import Path

import pytest
from PIL import Image, ImageChops

import kumo_admin

PAGES = Path(__file__).parent / "looks"
STATIC = Path(kumo_admin.__file__).parent / "static"
ADDRESS = "http://looks.test"
# Differences of colour that nobody sees, such as those at the edges of letters
VISIBLE = 24
# What stands out from the background, however faint
SEEN = 8
TOLERATED = 0.004
# White letters need more contrast than Kumo's buttons give them. The mark of the chosen tab and the arrow
# between breadcrumbs are drawn in another way.
OTHERWISE = {
    "breadcrumbs": 0.04,
    "button-destructive": 0.56,
    "button-primary": 0.2,
    "tabs": 0.05,
}


def pictures(browser, name, mode, css=""):
    def answer(route):
        path = route.request.url.removeprefix(ADDRESS)
        route.fulfill(
            path=STATIC / path.removeprefix("/static/") if path.startswith("/static/") else PAGES / path[1:]
        )

    page = browser.new_page(viewport={"width": 900, "height": 900}, reduced_motion="reduce")
    page.route(f"{ADDRESS}/**", answer)
    page.goto(f"{ADDRESS}/{name}.html")
    # Both pages scroll a part to the same place. In Firefox the edges of letters depend on it.
    page.add_style_tag(content="html { scroll-padding: 0 !important; }" + css)
    if mode == "dark":
        page.evaluate("document.documentElement.dataset.mode = 'dark'")
    page.evaluate("document.fonts.ready.then(() => true)")
    found = {
        part.get_attribute("data-specimen"): Image.open(
            BytesIO(part.screenshot(animations="disabled"))
        ).convert("RGB")
        for part in page.locator("[data-specimen]").all()
    }
    page.close()
    return found


def different(first, second, least):
    """How many pixels differ by at least so much in one of the three colours."""
    red, green, blue = ImageChops.difference(first, second).split()
    return sum(ImageChops.lighter(ImageChops.lighter(red, green), blue).histogram()[least:])


def difference(real, own):
    """The share of what the real picture shows that looks different. Empty space does not count."""
    empty = Image.new("RGB", real.size, real.getpixel((0, 0)))
    return different(real, own, VISIBLE) / different(real, empty, SEEN)


def too_different(real, own):
    shares = {name: difference(real[name], own[name]) for name in real}
    return {name: round(share, 4) for name, share in shares.items() if share > OTHERWISE.get(name, TOLERATED)}


def test_parts_have_the_size_of_those_of_kumo(browser):
    real, own = (pictures(browser, name, "light") for name in ("kumo", "theme"))
    assert len(real) > 20
    assert {name: picture.size for name, picture in own.items()} == {
        name: picture.size for name, picture in real.items()
    }


@pytest.fixture
def chromium(browser):
    if browser.browser_type.name != "chromium":
        pytest.skip("Other engines place letters differently by a part of a pixel.")
    return browser


@pytest.mark.parametrize("mode", ["light", "dark"])
def test_parts_look_like_those_of_kumo(chromium, mode):
    real, own = (pictures(chromium, name, mode) for name in ("kumo", "theme"))
    assert too_different(real, own) == {}


def test_the_comparison_notices_small_faults(chromium):
    real = pictures(chromium, "kumo", "light")
    faults = {
        "input { visibility: hidden }": {"checkbox", "radio", "switch", "input"},
        ".icon { visibility: hidden }": {"button-icon", "icon-button", "sidebar"},
        "* { border-radius: 0 !important }": {"button-primary", "button-secondary", "badge"},
        "* { color: transparent !important }": {"tabs", "table", "breadcrumbs", "link", "headings"},
    }
    for css, expected in faults.items():
        found = too_different(real, pictures(chromium, "theme", "light", css=css))
        assert expected - found.keys() == set(), css
