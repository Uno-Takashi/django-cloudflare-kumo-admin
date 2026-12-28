"""Markup and stylesheets that other apps bring into the pages."""

import pytest
from example.library.models import Genre
from playwright.sync_api import expect

ADD = "(place, html) => place.insertAdjacentHTML('afterbegin', html)"
TABS = """
<div id="foreign">
  <ul role="tablist">
    <li role="tab" aria-controls="de" aria-selected="false"><a href="#de">DE</a></li>
    <li role="tab" aria-controls="fr" aria-selected="false"><a href="#fr">FR</a></li>
  </ul>
  <div role="tabpanel" id="de">Deutsch</div>
  <div role="tabpanel" id="fr">Français</div>
</div>"""
RANGE = """
<div class="admindatefilter">
  <p class="datetime"><span class="field"><label>Date:</label>
    <input type="text" class="vDateField" value="2026-03-01">
    <span class="datetimeshortcuts"><a href="#today">Today</a> | <a href="#calendar">Calendar</a></span>
    </span></p>
</div>"""


@pytest.fixture
def form(goto, library):
    return goto(f"library/book/{library.pk}/change/")


def add(page, html: str) -> None:
    page.locator("#content form").first.evaluate(ADD, html)


def test_tabs_of_another_app(form):
    add(form, TABS)
    address = form.url
    form.get_by_role("tab", name="DE").click()
    expect(form.get_by_text("Français")).to_be_visible()
    form.get_by_role("tab", name="DE").press("ArrowRight")
    assert form.locator("#foreign [hidden], #foreign [aria-selected=true]").count() == 0
    assert form.url in (address, f"{address}#de")


def test_the_address_of_a_tab_of_another_app(goto, library, watched):
    watched.add_init_script(
        "addEventListener('readystatechange', () => {"
        "  if (document.readyState !== 'interactive') return;"
        "  document.querySelector('#content form').insertAdjacentHTML('afterbegin', "
        "    '<div role=tabpanel id=fr>Français</div>');"
        "}, true);"
    )
    goto(f"library/book/{library.pk}/change/#fr")
    expect(watched.get_by_text("Français")).to_be_visible()
    # The rest of the script has run.
    expect(watched.locator("html[data-ready]")).to_have_count(1)


def test_stylesheets_of_django(goto, library, configure):
    """Other apps load them again."""
    configure(STYLES=["/static/admin/css/forms.css", "/static/admin/css/widgets.css"])
    library.genres.add(Genre.objects.create(name="Novel"))
    page = goto(f"library/book/{library.pk}/change/")
    expect(page.locator(".selector-chosen-title")).to_be_visible()
    look = "e => [getComputedStyle(e).color, getComputedStyle(e).backgroundColor]"
    available, chosen = (
        page.locator(f".selector-{side}-title").evaluate(look) for side in ("available", "chosen")
    )
    assert chosen == available
    label = page.locator(".selector-chosen-title label")
    assert label.evaluate(look)[0] == chosen[0]
    add(page, '<div class="submit-row"><a class="deletelink" href="#x">Delete it</a></div>')
    height = page.get_by_role("button", name="Save", exact=True).first.bounding_box()["height"]
    for name in ("Delete it", "Delete"):
        link = page.get_by_role("link", name=name, exact=True).first
        assert link.evaluate("link => link.scrollHeight <= link.clientHeight")
        assert link.bounding_box()["height"] == pytest.approx(height, abs=1)


def test_a_filter_for_dates(goto, library, configure, form):
    configure(STYLES=["/static/admin/css/widgets.css"])
    page = goto(f"library/book/{library.pk}/change/")
    add(page, RANGE)
    page.evaluate("""() => {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync('.admindatefilter .datetimeshortcuts { position: absolute; padding-top: 4px }');
        document.adoptedStyleSheets = [sheet];
    }""")
    parts = [page.locator(f".admindatefilter {part}") for part in ("label", "input", ".datetimeshortcuts")]
    label, field, shortcuts = (part.bounding_box() for part in parts)
    assert label["y"] + label["height"] <= field["y"] + 14
    is_beside = shortcuts["x"] >= field["x"] + field["width"]
    assert is_beside or shortcuts["y"] >= field["y"] + field["height"]


def test_bold_text_in_an_editor(form):
    add(form, '<div contenteditable="true"><p>A <strong>bold</strong> word</p></div>')
    weight = form.locator("[contenteditable] strong").evaluate("e => getComputedStyle(e).fontWeight")
    assert int(weight) >= 700


def test_a_link_that_deletes_a_translation(form):
    add(form, '<div class="parler-language-tabs"><a class="deletelink" href="#x">&nbsp;</a></div>')
    image = form.locator(".parler-language-tabs a").evaluate("a => getComputedStyle(a).backgroundImage")
    assert "delete" in image


def test_a_row_of_a_stacked_inline_from_another_template(form):
    add(
        form,
        """<div class="inline-related"><h3>First</h3><fieldset class="module"><div class="form-row">
        <div class="form-field"><label for="other">Name</label><div class="control"><input id="other">
        </div></div></div></fieldset></div>""",
    )
    heading = form.get_by_role("heading", name="First").bounding_box()
    assert form.locator("label[for=other]").bounding_box()["y"] >= heading["y"] + heading["height"]


def test_a_table_from_another_template(form):
    add(form, '<table id="change-history"><tr><th>Object</th><td>First</td></tr></table>')
    cells = form.locator("table#change-history").locator("th, td")
    for cell in cells.all():
        assert cell.evaluate("cell => parseFloat(getComputedStyle(cell).paddingInlineStart)") >= 8


def test_a_filter_with_a_template_like_that_of_django(goto, library):
    page = goto("library/book/")
    page.locator("#changelist-filter").evaluate(
        ADD,
        """<details data-filter-title="shelf" open><summary>By shelf</summary>
        <ul><li class="selected"><a href="?">Any</a></li><li><a href="?shelf=1">First</a></li></ul>
        </details>""",
    )
    look = """link => {
        const { left, height } = link.getBoundingClientRect();
        const { color, backgroundColor } = getComputedStyle(link);
        return [left, height, color, backgroundColor, getComputedStyle(link.closest('ul')).listStyleType];
    }"""
    of_theirs = page.locator("[data-filter-title=shelf] .selected a").evaluate(look)
    assert of_theirs == page.locator("details.filter .selected a").first.evaluate(look)
