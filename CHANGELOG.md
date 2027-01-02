# Changelog

The format follows [Keep a Changelog](https://keepachangelog.com/), the versions follow
[Semantic Versioning](https://semver.org/). Only a major version changes what the
[public interface](https://github.com/Uno-Takashi/django-cloudflare-kumo-admin/blob/main/specs/001-kumo-admin-theme/contracts/public-api.md) promises.

## Unreleased

- Inter 6.0.2: the narrow space in French numbers, and accents that are characters of their own, now come with the files
  for Latin letters. Pages no longer load the file with the symbols for them

## 1.1.0 (2027-01-01)

- In windows narrower than 1280 pixels, filters that stand beside a list (`list_filter_sheet = False`, and admin classes
  that do not use the classes of this package) open in a card at the side with the button "Filter". They stood below the
  list before. The button shows whether a filter is active
- The filters of `list_filter_sheet = True` open in the same card, which keeps a distance from the edges of the window. On a
  phone it comes from the side, too, and no longer from below

## 1.0.0 (2026-12-29)

The first version.

- Theme for all pages of the Django admin in the look of Cloudflare's dashboard, with the components of Kumo 2.22, light and dark
- Menus, dialogs, tabs, folding parts and the sidebar move as in Kumo, and stay still with reduced motion
- An accent out of Tailwind's colours or of your own, with readable text in both schemes
- Django 5.2, 6.0 and 6.1, Python 3.10 to 3.15, PyPy
- Chrome, Firefox and Safari
- Settings for branding, colours, sidebar and tabs; command search
- Options for lists, forms and inlines; actions with permissions and dialogs; 23 filters; widgets
- Components and charts for own pages
- Arabic, Chinese (simplified and traditional), French, German, Italian, Japanese, Korean, Portuguese (Brazil), Russian and
  Spanish, besides English; right-to-left layout
- Pages are printed with dark text on white. In the contrast themes of a system the current entries can be told
- A preview of the example project as static pages
- Works with a Content Security Policy that allows only nonces
