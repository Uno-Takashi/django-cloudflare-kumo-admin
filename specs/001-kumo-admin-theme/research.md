# Research: Theme for the Django admin in the look of Cloudflare's dashboard

Facts were read from the released packages on 2026-12-29: Django 5.2.9 and 6.1.4, @cloudflare/kumo 2.22.0,
Tailwind CSS 4.3.5, @phosphor-icons/core 2.1.1.

## R1. Clean Architecture for an admin theme

**Decision**: yes, in a light form. Three layers with an enforced direction, and a Django edge that stays idiomatic.

**Rationale**: an admin theme is mostly templates and CSS, and `ModelAdmin` *is* the framework: hiding it behind
interfaces would add code without a second implementation ever existing. But the parts that go wrong in themes are pure
rules: which navigation item is current, what a user may see, how a colour scale becomes tokens, how actions are
grouped. Those have no reason to know Django, and are quick to test in isolation.

**Alternatives considered**: full ports and adapters around the ORM, forms and templates (rejected: a large surface that
only mirrors Django); no layers (rejected: settings, permissions, URL matching and search would end up in the admin
site, and each rule would need a request to be tested).

## R2. Which versions

**Decision**: Django 5.2, 6.0, 6.1; Python 3.10 to 3.15 and PyPy 3.11; tests on Linux. No upper limits.

**Rationale**: every Python that these releases support themselves: 5.2 from 3.10, the others from 3.12. 5.2 is the only
older release with security support. An upper limit in a library keeps projects from updating, and the resolver would
choose an old version of the package instead of reporting the conflict.

## R3. What changed in the admin between 5.2 and 6.1

| Change | Consequence |
|---|---|
| `{% csp_nonce_attr %}` is built in, `Media.render(attrs=...)` exists | Our own `{% nonce %}` and `{% media_with_nonce %}` tags, the same on every version |
| `InclusionAdminNode` takes a new first argument | We do not subclass it |
| Actions on the change form (`{% change_form_admin_actions %}`) | Rendered when the view supplies `action_form` |
| `admin_filters` (`to_object_display_value`, `truncated_unordered_list`) | Equivalents in our tag library |
| Breadcrumbs became `<ol>`, `coltype` and the title area moved | Our templates own the layout; both breadcrumb forms are styled |
| Pagination and calendars use new markup (`dialog`, `button`) | The CSS targets both forms |

## R4. Styling widgets of admin classes that do not use the theme

**Decision**: leave the widgets alone. Only the template of radio buttons and checkboxes is replaced, while the template
of the form renders.

**Rationale**: our stylesheet styles the elements themselves, so Django's own fields already fit, in any admin class and on
pages of other apps. Django puts each choice into a `div` of its own with its label beside it; ours are rows of labels.

## R5. Column display

**Decision**: the `display` decorator returns finished, escaped HTML instead of setting attributes a custom list renderer
reads.

**Rationale**: Django's own `result_list` and read-only fields then work unchanged on every version.

## R6. Kumo without React

Kumo is a library of React components. Its package contains the components, a file with the design tokens as CSS variables,
and no stylesheet for the components: they carry Tailwind classes, from which the build of a project makes one.

| | 1. Tailwind classes in our templates | 2. Write CSS against Kumo's variables | 3. Read the classes from the components, write rules for our selectors |
|---|---|---|---|
| Look | Exact for our own markup | As good as the eye that wrote it | Exact |
| Django's own markup, and that of other apps | Has no classes, so a second stylesheet is needed for it | Fits | Fits: the rules are written for selectors |
| Templates of projects | Need Tailwind to use a class that we do not | Plain HTML | Plain HTML |
| Update of Kumo | Somebody has to compare every class | Nothing happens; somebody has to notice | The generated file changes, and the diff shows which class |

**Decision**: the third. `frontend/kumo/extract.mjs` renders the components on the server side of React, for each combination of
their options, and reads the classes. It finds what all combinations share and what belongs to one variant or one size, and
writes that with `@apply` for the selectors of this theme (`frontend/src/generated/kumo.css`, 50 rules). Left and right
become start and end, and states that Kumo keeps in `data-` attributes become those of native elements. Tailwind compiles it
once, when the package is built. `frontend/kumo/parts.mjs` is the list of the parts.

Menus, dialogs and the command palette are drawn by Kumo only in a browser. Their classes are written into the list, and the
build fails when Kumo's code no longer contains them.

**Check**: `frontend/kumo/looks.mjs` puts 25 real components and the same parts of the theme on two pages.
`tests/e2e/test_looks.py` compares their pictures in light and dark. It counts what is drawn, not the empty space around it. 21
parts differ in less than 0.4 percent. The others are the two filled buttons, where the theme has more contrast, the arrow
between breadcrumbs, and the mark of a tab, which Kumo places with a script. The same test hides icons, texts, fields and round
corners to see that it notices.

**Where the theme differs on purpose**

| | Kumo | Here | Reason |
|---|---|---|---|
| Filled buttons | A gloss from the upper to the lower edge | It ends above the text | White text on it has 3.7 to 1 at its upper edge; WCAG AA asks for 4.5 |
| Red buttons | `#fb2c36` | Darker by a tenth | White text on it has 3.8 |
| `text-kumo-subtle`, light | 55.6 % lightness | 52 % | 4.3 on the grey of a row under the pointer |
| `text-kumo-warning`, light | 59.7 % lightness | 54 % | 4.2 on white, and less on the yellow of a message |
| Fields on touch screens | 14 pixels | 16 pixels | Safari on phones zooms in when a field has smaller letters |

**Licences**: Kumo, Tailwind CSS and Phosphor are MIT, Inter is under the SIL Open Font License. `THIRD_PARTY_NOTICES.md` contains
them.

## R7. Delivering CSS

**Decision**: one minified file in four cascade layers: the variables, a small reset, the rules from Kumo, the theme. The rules
from Kumo have no specificity (`:where()`), so every rule of the theme can change them. A theme from settings is served as a
small versioned stylesheet by the admin site.

**Rationale**: no Node.js for users; no inline `<style>`, so a strict policy works. The reset leaves out elements in `.contents`,
where text of a project keeps its spaces.

**Dark mode**: Kumo's variables use `light-dark()`, which follows `color-scheme`. A script in the head sets `data-mode` on the
page, the attribute that Kumo itself uses.

## R8. JavaScript

**Decision**: one own file; no React, no Alpine.js, no HTMX. Menus use the Popover API, dialogs are `<dialog>` opened by
`commandfor`, tabs follow the pattern of the ARIA Authoring Practices.

**Rationale**: the browser does most of the work: focus, Escape and the top layer. Alpine's standard build evaluates strings,
which needs `unsafe-eval`. Conditional fields have expressions in the same style, read by a small parser that never evaluates
code.

## R9. The frame of the dashboard

The dashboard needs an account, so its look is taken from the pictures in Cloudflare's documentation, from Kumo's `Sidebar` and
from its examples.

| In the dashboard | Here |
|---|---|
| A white sidebar as high as the page, with the account at its top | The same, with the name of the site and `SITE_DROPDOWN` |
| "Quick search…" below it, with the keys | Opens the command search |
| Entries with grey icons and lines that lead to their children | `SIDEBAR`, or all applications |
| A button at the lower edge that folds the sidebar to icons | The same; the choice is remembered |
| A bar with breadcrumbs, "Add", search, help and the user | Breadcrumbs, a menu of all models that the user may add, search, colours, languages, user |
| A large title with a grey line below it | The name of the list or of the record, and its description |
| Cards: a grey frame with a small heading, and a white surface in it | Fieldsets, inlines, filters and the list of applications |
| Tables with search and filters above them, pages below them | The same |

**Decision**: header, sidebar and content are areas of a grid; the page scrolls, and the first two keep their place with
`position: sticky`. On narrow screens the sidebar lies over the page.

**Rationale**: when only the `main` element scrolls, a long list prints only its first page, a phone never hides its address
bar, and the browser does not restore the position when going back.

## R10. Icons

**Decision**: inline SVG from a data file with the icons of Phosphor, which Kumo uses: regular, bold and filled. A name is found in
every spelling, `shopping-cart` and `ShoppingCart`. An unknown name becomes a circle and a warning of `check`.

**Rationale**: a page carries only the icons it shows, and nothing jumps while a font loads. The data file has 1.9 MB on the
server and 0 in the browser. The thin, light and duotone styles are left out; Kumo does not use them.

## R11. Fields

**Decision**: native elements with the look of Kumo's: `<input type="checkbox">`, `<select>` and so on. Ticks and dots are masks
and gradients, the thumb of a switch is a pseudo-element.

**Rationale**: Kumo's fields are trees of elements that need its scripts. Native ones are what Django writes, and they work
with a keyboard, with a screen reader and in forms without any script.

## R12. Colours

**Decision**: Kumo's own variables. An accent sets four of them: the colour of buttons, the same under the pointer, and links and
marks in light and dark. Python chooses them from a scale of Tailwind's colours, which Kumo is made of, or computes them from one
colour. A base colour gives a trace of its hue to all greys and leaves their lightness.

**Rationale**: the steps are those that Kumo takes: 600 for buttons, 800 and 400 for links. If text on one of them would have
less than 4.5 to 1, the next darker or lighter one is taken, and a computed tone of the hue if there is none, as for yellow.

**Consequence**: `light-dark()` needs Chrome 123, Firefox 120 or Safari 17.5, and popovers need Firefox 125.

## R13. Motion

**Decision**: the times, distances and curves of Kumo, written by hand in `src/motion.css`. The build stops if Kumo no longer has
the classes or constants that they come from.

| Part | In Kumo | Here |
|---|---|---|
| Menus, calendar, clock | 150 ms from 95 % and transparent, growing from the button | The same, with `@starting-style` |
| Dialogs, command search | 150 ms from 90 % and transparent; the page behind fades in 150 ms | The same |
| Panel of the filters | 200 ms; on a phone 450 ms from below, `cubic-bezier(0.32, 0.72, 0, 1)` | A card that comes from the side on every screen in 200 ms, along the same curve |
| Tabs | The mark glides and changes its width, 200 ms | The same, with the Web Animations API |
| Folding parts | Height and opacity in 100 ms, the arrow turns by 180° | `<details>` with `interpolate-size` |
| Sidebar | 250 ms, `cubic-bezier(0.77, 0, 0.175, 1)`; icons stay, names of groups become lines, arrows turn in 200 ms | The same |
| Buttons | They change at once | The same |

**Rationale**: Kumo sets its state in attributes such as `data-starting-style` with React; the browser can do it alone. A browser
that lacks a feature shows the end at once, which is what `prefers-reduced-motion` asks for as well.

## R14. The name

"Kumo" is the name of Cloudflare's design system, and "Cloudflare" is a trademark. The name of the package says what the theme
is made from and what it looks like; the README says that the projects are not connected. No logo is used, not even a cloud
in its place. Whether the package may carry the name on PyPI is to be decided before a release.
