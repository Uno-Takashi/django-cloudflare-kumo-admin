"""Parts move for as long as those of Kumo, and not at all for people who do not want that."""

import pytest
from playwright.sync_api import expect

# The changes that run right now: what changes, of which part, how long, and where it starts
RUNNING = """() => document.getAnimations().map((change) => ({
    name: change.transitionProperty ?? 'mark',
    part: change.effect.target.id || change.effect.target.localName,
    pseudo: change.effect.pseudoElement,
    time: change.effect.getComputedTiming().duration,
    from: change.effect.getKeyframes()[0],
}))"""


def moves(page, action: str) -> dict:
    """What `action` sets in motion: `{(part, property): (milliseconds, first frame)}`."""
    expect(page.locator("html[data-ready]")).to_be_attached()
    found = page.evaluate(
        f"async () => {{ {action}; await new Promise(requestAnimationFrame); return ({RUNNING})(); }}"
    )
    return {
        (f"{change['part']}{change['pseudo'] or ''}", change["name"]): (change["time"], change["from"])
        for change in found
    }


def test_a_menu_grows_from_its_button(goto):
    page = goto()
    found = moves(page, "document.querySelector('#user-menu-trigger').click()")
    time, start = found["user-menu", "scale"]
    assert (time, float(start["scale"])) == (150, 0.95)
    assert found["user-menu", "opacity"][0] == 150
    menu = page.locator("#user-menu")
    origin = menu.evaluate("(menu) => parseFloat(getComputedStyle(menu).transformOrigin)")
    button = page.locator("#user-menu-trigger").bounding_box()
    page.evaluate("Promise.all(document.getAnimations().map(({ finished }) => finished))")
    assert menu.bounding_box()["x"] + origin == pytest.approx(button["x"] + button["width"] / 2, abs=1)


def test_a_dialog_grows_and_shrinks(goto):
    page = goto()
    command = page.locator("#command")
    found = moves(page, "document.querySelector('#command').showModal()")
    time, start = found["command", "scale"]
    assert (time, float(start["scale"])) == (150, 0.9)
    page.locator("#command-input").fill("book")
    expect(command.get_by_role("option").first).to_be_visible()
    found = moves(page, "document.querySelector('#command').close()")
    # The other browsers cannot wait with taking it away.
    if page.context.browser.browser_type.name == "chromium":
        assert found["command", "scale"][0] == found["command::backdrop", "opacity"][0] == 150
    expect(command).to_be_hidden()
    expect(page.locator("#command-input")).to_have_value("")


def test_the_mark_glides_to_the_next_tab(goto):
    page = goto("shop/order/add/")
    first, second = page.get_by_role("tab").first, page.get_by_role("tab").nth(1)
    expect(first).to_have_attribute("aria-selected", "true")
    second.scroll_into_view_if_needed()
    found = moves(page, "document.querySelectorAll('[role=tab]')[1].click()")
    [(time, start)] = [change for (_, name), change in found.items() if name == "mark"]
    assert time == 200
    boxes = first.bounding_box(), second.bounding_box()
    assert float(start["left"].removesuffix("px")) == pytest.approx(boxes[0]["x"] - boxes[1]["x"], abs=1)
    assert float(start["width"].removesuffix("px")) == pytest.approx(boxes[0]["width"], abs=1)


def test_the_sidebar_narrows_and_its_icons_stay(goto):
    page = goto()
    icon = page.locator("#nav-sidebar li > a > .icon").first
    before = icon.bounding_box()
    found = moves(page, "document.querySelector('#toggle-nav-sidebar').click()")
    assert found["sidebar", "width"][0] == 250
    expect(page.locator("#sidebar")).to_have_css("width", "57px")
    after = icon.bounding_box()
    assert after["x"] - before["x"] == pytest.approx(-6, abs=0.5)
    assert after["x"] + after["width"] / 2 == pytest.approx(28, abs=0.5)


@pytest.mark.parametrize(("width", "time", "start"), [(1280, 200, "100%"), (390, 450, "0px 100%")])
def test_filters_slide_in(goto, width, time, start):
    page = goto("shop/order/")
    page.set_viewport_size({"width": width, "height": 800})
    found = moves(page, "document.querySelector('#changelist-filter-sheet').showModal()")
    assert found["changelist-filter-sheet", "translate"][0] == time
    assert found["changelist-filter-sheet", "translate"][1]["translate"] == start
    page.evaluate("Promise.all(document.getAnimations().map(({ finished }) => finished))")
    box = page.locator("#changelist-filter-sheet").bounding_box()
    assert (box["x"] + box["width"], box["y"] + box["height"]) == (width, 800)
    if width == 390:
        assert (box["x"], box["height"] <= 0.85 * 800) == (0, True)


def test_a_part_opens_line_by_line(goto, library):
    page = goto(f"library/book/{library.pk}/change/")
    if not page.evaluate("CSS.supports('interpolate-size', 'allow-keywords')"):
        pytest.skip("This browser shows it at once.")
    heights = page.evaluate(
        """async () => {
            const part = document.querySelector('#content-main details');
            const later = (time) => new Promise((resolve) => setTimeout(resolve, time));
            part.style.setProperty('--time', '1000ms');
            const heights = [part.offsetHeight];
            part.querySelector('summary').click();
            await later(400);
            heights.push(part.offsetHeight);
            await later(1000);
            return [...heights, part.offsetHeight];
        }"""
    )
    assert heights[0] < heights[1] < heights[2]


@pytest.mark.parametrize(
    ("path", "action"),
    [
        ("", "document.querySelector('#user-menu-trigger').click()"),
        ("", "document.querySelector('#command').showModal()"),
        ("", "document.querySelector('#toggle-nav-sidebar').click()"),
        ("shop/order/", "document.querySelector('#changelist-filter-sheet').showModal()"),
        ("shop/order/add/", "document.querySelectorAll('[role=tab]')[1].click()"),
        ("library/book/add/", "document.querySelector('#content-main details > summary').click()"),
    ],
)
def test_nothing_moves_with_reduced_motion(watched, goto, path, action):
    watched.emulate_media(reduced_motion="reduce")
    page = goto(path)
    assert moves(page, action) == {}


def test_a_dialog_keeps_its_form_while_it_disappears(goto):
    page = goto("shop/order/")
    sheet = page.locator("#changelist-filter-sheet")
    for number, dialog in enumerate(page.locator("dialog").all()):
        dialog.evaluate("dialog => { dialog.showModal(); dialog.close(); dialog.style.display = 'flex'; }")
        assert dialog.evaluate("dialog => getComputedStyle(dialog).flexDirection") == "column", number
        dialog.evaluate("dialog => dialog.removeAttribute('style')")
    expect(sheet).to_be_hidden()


def test_a_field_has_the_focus_while_its_part_still_opens(goto, library):
    page = goto(f"library/book/{library.pk}/change/")
    field = page.locator("#id_summary")
    field.evaluate("field => { field.closest('details').open = true; field.focus(); }")
    expect(field).to_be_focused()
