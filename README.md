# django-cloudflare-kumo-admin

[![CI](https://github.com/Uno-Takashi/django-cloudflare-kumo-admin/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Uno-Takashi/django-cloudflare-kumo-admin/actions/workflows/ci.yml?query=branch%3Amain)
[![PyPI](https://img.shields.io/pypi/v/django-cloudflare-kumo-admin?label=PyPI&logo=python)](https://pypi.org/project/django-cloudflare-kumo-admin/)
[![PyPI - Downloads](https://img.shields.io/pypi/dw/django-cloudflare-kumo-admin?label=PyPI%20download&logo=python)](https://pypi.org/project/django-cloudflare-kumo-admin/)
[![Coverage](https://img.shields.io/endpoint?url=https://django-cloudflare-kumo-admin.u-not.app/coverage/badge.json)](https://django-cloudflare-kumo-admin.u-not.app/coverage/)

A theme for the Django admin in the look of Cloudflare's dashboard, built on [Kumo](https://github.com/cloudflare/kumo),
Cloudflare's design system. Without React, and with options for lists, filters, forms, actions and dashboards.

**Works in Chrome, Firefox and Safari.** The browser tests run in the engines of all three.

![A list with labels, row actions and a menu](docs/images/list.png)

- **Nothing to rewrite.** Plain `admin.ModelAdmin` classes are themed as they are.
- **Django only.** No other Python dependency, and no Node.js in your project: the stylesheet is in the package.
- **The frame of the dashboard.** A white sidebar with "Quick search…" that folds to a rail of icons, breadcrumbs in a slim bar,
  a menu to add records from every page, cards with a grey heading, and tables with their search and filters above them.
- **Kumo's components, without React.** The rules for buttons, fields, tabs, tables, menus and more are taken from the
  components themselves. A test compares 25 parts with the real ones, picture by picture, in light and in dark.
- **It moves like Kumo.** Menus, dialogs, tabs, folding parts and the sidebar take as long and follow the same curves,
  and stay still for people who ask their system for less motion.
- **One accent colour.** Give one of Tailwind's colours or your own, and text on it and in it stays readable in both schemes.
- **Nothing from other servers.** One stylesheet, two scripts and the font Inter, about 80 kB compressed, and more than
  4,500 icons of the Phosphor family, of which a page carries only its own.
- **Strict security policy.** No inline scripts, styles or event handlers. It works with a Content Security Policy that
  allows only nonces.
- **Twelve languages.** English, Arabic, Chinese (simplified and traditional), French, German, Italian, Japanese, Korean,
  Portuguese (Brazil), Russian and Spanish. Other languages show Django's own translations and a few English texts.
- **Tested versions.** Django 5.2, 6.0 and 6.1, with every Python that the release supports, from 3.10 to 3.15,
  and PyPy.

**[Look at the preview](https://django-cloudflare-kumo-admin.u-not.app/)**: the example project as static pages, in all
languages, light and dark. Saving and running actions need a server, so they do nothing there.

## 💾 Installation

Not released yet. Until then:

```bash
pip install git+https://github.com/Uno-Takashi/django-cloudflare-kumo-admin
```

Put it **before** `django.contrib.admin`:

```python
INSTALLED_APPS = [
    "kumo_admin",
    "django.contrib.admin",
    # ...
]
```

That is all. For the options, change the base class where you need them:

```python
from django.contrib import admin

from kumo_admin.admin import ModelAdmin
from kumo_admin.decorators import display

from .models import Order


@admin.register(Order)
class OrderAdmin(ModelAdmin):
    list_display = ["number", "customer", "show_status"]
    warn_unsaved_form = True

    @display(description="Status", ordering="status", label={"paid": "success", "cancelled": "danger"})
    def show_status(self, order):
        return order.status, order.get_status_display()
```

And the look of the site in the settings:

```python
KUMO_ADMIN = {
    "SITE_HEADER": "Bookshop",
    "SITE_SYMBOL": "book-open-text",
    "THEME_ACCENT": "indigo",
}
```

## 🎁 What is in it

| | |
|---|---|
| **Site** | Light and dark, accent and base colours, own logo, sidebar with groups, badges and permissions, tabs, language menu, environment label |
| **Search** | A command menu (Ctrl+K or ⌘K) for pages, records and own results |
| **Lists** | Labels, two-line cells, menus in cells, content below a row, ordering by dragging, a paginator that does not count |
| **Filters** | 23 filters with form fields: text, checkboxes, dropdowns, autocomplete, numbers, sliders, dates |
| **Actions** | Above a list, on rows, on a form and next to Save, with permissions, menus and dialogs with forms |
| **Forms** | Tabs, conditional fields, compact layout, a warning about unsaved changes, widgets |
| **Inlines** | Tabs, folding, ordering, pages, a counter, inlines without a foreign key |
| **Own pages** | Cards, tables, charts, progress bars and more as template components |

![The first page with cards and charts](docs/images/dashboard.png)

![A form with tabs and inlines, in dark mode](docs/images/form-dark.png)

## 📚 Documentation

- [Installation](docs/installation.md): own admin sites, security policy
- [Settings](docs/settings.md): everything in `KUMO_ADMIN`
- [Lists and filters](docs/lists.md)
- [Actions](docs/actions.md)
- [Forms, inlines and widgets](docs/forms.md)
- [Components and own pages](docs/components.md)
- [Limits](docs/limits.md): what is not included
- [Development](docs/development.md): the Dev Container, tests, architecture
- [Changelog](CHANGELOG.md)

## 📝 Licence

MIT. Parts of Kumo and Tailwind CSS, the icons of Phosphor, the font Inter, Chart.js and Django's templates are
included; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

This project is not affiliated with, endorsed by or supported by Cloudflare or the Django Software Foundation. "Cloudflare" and
"Kumo" name the design that it follows and the library that it takes it from. It contains no logo of Cloudflare.
