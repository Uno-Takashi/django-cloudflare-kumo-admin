# Components and own pages

## The first page

`DASHBOARD_CALLBACK` adds to the context of the first page, and a template of your project shows it:

```python
def dashboard(request, context):
    context["numbers"] = [
        {"title": "Open orders", "value": 12, "note": "3 new today", "icon": "package"},
        {"title": "Revenue", "value": "$4,800", "note": "June to July"},
    ]
    context["revenue"] = {
        "labels": ["May", "June", "July"],
        "datasets": [{"label": "Revenue", "data": [1200, 1900, 1700]}],
    }
    return context
```

```django
{# templates/admin/index.html #}
{% extends "admin/index.html" %}
{% load kumo_admin %}

{% block dashboard %}
{% component "kumo_admin/components/stats.html" with items=numbers %}{% endcomponent %}
<div class="dashboard-section">
  {% component "kumo_admin/components/card.html" with title="Revenue" %}
    {% component "kumo_admin/components/chart/bar.html" with data=revenue label="Revenue by month" %}{% endcomponent %}
  {% endcomponent %}
</div>
{% endblock %}
```

The folder of this template has to be found before the one of the theme: use `DIRS` in `TEMPLATES`, or an app that stands
before `kumo_admin`. Every user of the admin sees the first page: ask `request.user.has_perm("shop.view_order")` in the
function before you add numbers that not all of them may see. The list of applications follows below it. To leave the list out, override the block `content`
instead.

## Using components

`{% component "template" with key=value %}content{% endcomponent %}` shows a template. The content is its `children`.
Components see only what they are given, besides the request and the user. `include_context` passes everything on.

`{% capture as name silent %}...{% endcapture %}` keeps a piece of HTML for later, for example for the foot of a card.

All templates are in `kumo_admin/components/`:

| Component | Values |
|---|---|
| `button.html` | `href`, or `submit`, `name`, `value`, `form`; `variant`, `size`, `icon`, `title`, `attrs` |
| `card.html` | `title`, `description`, `title_icon`, `icon`, `label`, `action`, `footer`, `href`, `size`; `title_class`, `icon_class` |
| `chart/bar.html`, `chart/line.html` | `data`, `options`, `height`, `width`, `label`, `tooltip` |
| `container.html` | Centres its content, at most 1200 pixels wide |
| `flex.html` | Its content in a row, or with `col` in a column |
| `icon.html` | The name of the icon is the content |
| `link.html` | `href`, `icon`, `external` |
| `navigation.html` | `items` with `title`, `link`, `icon`, `active`; `label` |
| `progress.html` | `title`, `description`, `value`, `color`, `progress_class`; or `items` with `title`, `value`, `color` |
| `separator.html` | `vertical` |
| `stats.html` | `items` with `title`, `value`, `note`, `icon`: numbers side by side in one card |
| `table.html` | `table` with `headers`, `rows`, `empty`; `title`, `height` |
| `text.html`, `title.html` | Only their content |
| `tracker.html` | `data` with `color`, `tooltip`, `href`; `label`, `size` |

All of them take `class`, except the table. `size="small"` makes a button, a card or a tracker smaller. Colours are the names
of labels: `success`, `info`, `warning`, `danger` and so on.

Icons in your own markup: `{% icon "truck" %}`.

### Charts

`data` and `options` are what [Chart.js](https://www.chartjs.org/docs/latest/) expects, as Python objects or as JSON.
Texts, grid and tooltips follow the theme, in light and in dark. Up to eight series have fixed colours of their own;
`borderColor` and `backgroundColor` in a dataset change them, for example to `"var(--primary)"`.

- `label` is the name of the chart for screen readers. Every chart also offers its numbers as a table.
- `suffixYAxis` in a dataset puts a unit behind the numbers of its axis. `displayXAxis` and `displayYAxis` hide an axis with `False`,
  and `maxTicksXLimit` limits the labels below.
- `options={"indexAxis": "y"}` lays the bars down.
- Axes of the type `time` do not work, because Chart.js needs another package for them. Use texts as labels.
- The script of Chart.js is loaded only on pages with a chart.

### Components with their own data

```python
from kumo_admin.components import BaseComponent, register_component


@register_component
class OrderTotal(BaseComponent):
    def get_context_data(self, **kwargs):
        orders = Order.objects.filter(status=kwargs["status"])
        return {**kwargs, "children": orders.count()}
```

```django
{% component "kumo_admin/components/title.html" with component_class="OrderTotal" status="paid" %}{% endcomponent %}
```

`self.request` is the request. The module has to be imported, for example by `admin.py`.

### Classes for the arrangement

A few classes place the parts of an own page:

| | |
|---|---|
| Equal columns | `columns-2`, `columns-3`, `columns-4`, below each other on narrow screens |
| A row, a column | `row`, which breaks where the room ends, and `stack` |
| More space between them | `gap-large` on `row` and `stack` |

Buttons, labels and cards are plain HTML with classes: `<button>` or `<a class="button">`, each with `outlined` or `text`,
`small` or `large`; `<span class="chip">`; `<div class="card">`. `data-variant` has the colour of a button or a label: `success`,
`info`, `warning` or `danger`, and for a label also `primary`, `secondary` or `outline`.

A card has a heading and a body on a surface of its own:

```html
<div class="card">
  <header><h2>Revenue</h2></header>
  <section>All orders of this year</section>
</div>
```

Headings, paragraphs and other blocks have no space of their own. An element with the class `contents` gives it back:

```html
<div class="contents">
  <h3>How we count</h3>
  <p>An order counts when it is paid.</p>
</div>
```

For everything else, add a stylesheet with `STYLES`. It wins over the theme without `!important`, and can use Kumo's
variables, such as `var(--color-kumo-brand)`, `var(--color-kumo-line)` or `var(--text-color-kumo-subtle)`.

## Own pages

A class-based view with the frame of the admin:

```python
from django.views.generic import TemplateView

from kumo_admin.views import ModelAdminViewMixin


class OrderReport(ModelAdminViewMixin, TemplateView):
    title = "Report"
    permission_required = "shop.view_order"
    template_name = "shop/report.html"
```

It belongs to a model, or to the whole site:

```python
class OrderAdmin(ModelAdmin):
    custom_urls = [("report/", "shop_order_report", OrderReport.as_view())]


KUMO_ADMIN = {
    "SITE_VIEWS": [("report/", "report", "shop.views.OrderReport")],
}
```

Each entry has the address, its name (`admin:shop_order_report`) and the view. `SITE_VIEWS` takes the dotted path of the
class. The template extends `admin/base_site.html` and fills the block `content`.

`permission_required` has to be set. The view is only reachable for users of the admin.
