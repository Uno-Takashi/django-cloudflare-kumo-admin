# Limits

What is not included, and what to use instead.

| Not included | Instead |
|---|---|
| Styles for other packages | They work with the general styles as far as they use Django's templates. See [Other packages](#other-packages) |
| Nested inlines | – |
| Lists of other objects on a form | An inline, or a [section](lists.md#content-below-a-row) of the list |
| Templates for django-crispy-forms | – |
| Filters above a list | `list_filter_sheet = False` places them beside it |
| A format for the values of a column | Format the value in the method |
| An editor for formatted text | The widget of an editor package |
| Widgets for passwords with a button to show them, for Select2 and for JSON schemas | Django's `autocomplete_fields` are styled |
| Autocomplete fields for own forms | – |
| Pages and stored results in the command search | It shows 20 records per model and 100 in all |

The stylesheet contains only a [small set of layout classes](components.md#classes-for-the-arrangement). Browsers older
than those in [Installation](installation.md#requirements) are not supported.

## Other packages

These were tried with the theme, without styles made for them: django-import-export, django-simple-history,
django-reversion, django-guardian, django-allauth, django-admin-rangefilter, django-admin-sortable2, django-mptt,
django-treebeard, django-ckeditor-5, django-tinymce, django-taggit, django-two-factor-auth, Django REST framework
(tokens), django-modeltranslation, django-parler, django-polymorphic, django-constance, django-money,
django-phonenumber-field and easy-thumbnails. The automatic tests do not include them.

## Differences from Kumo and the dashboard

| | Here |
|---|---|
| Contrast | Text has at least 4.5:1 (level AA). So the red of buttons is darker, the gloss of filled buttons ends above their text, and grey and yellow text is a little darker in light mode |
| Links in tables | The first column is a link in blue, as everywhere in the admin |
| Lists of choices | A `<select>` opens the list of the browser |
| Motion | Firefox and Safari close menus and dialogs at once, and Firefox also opens folding parts at once. Links that look like tabs load a page, so their mark does not glide |
| Forms | A form is a page, with its buttons in a bar at the lower edge. The dashboard often opens a panel at the side |
| Logo | None. `SITE_LOGO` or `SITE_SYMBOL` shows yours |
