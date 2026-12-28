// What of the admin looks like which component of Kumo: selectors on one side, components on the other. A part with
// `classes` is one that Kumo draws only in a browser; the build checks that Kumo still contains them.
import { createElement as h } from 'react';
import {
  Badge, Banner, Breadcrumbs, Button, Checkbox, Empty, Input, LayerCard, Link, Meter, Pagination, Radio, Select, Sidebar,
  Switch, Table, Tabs, Text,
} from '@cloudflare/kumo';

const without = (...names) => `:not(${names.join(', ')})`;
const nothing = () => {};
const danger = '[data-variant="danger"]';
const sizes = { sm: '.small', base: ':not(.small, .large)', lg: '.large' };

// Buttons of Django's scripts and of parts that do not look like one
const PLAIN = without(
  '.icon-button', '.plain', '[role="menuitem"]', '[role="option"]', '[role="tab"]', '.brand', '.datetimeshortcuts *', '.selector-chooseall', '.selector-clearall',
  '.selector-chooser *', '.calendarbox *', '.clockbox *',
);
const FIELDS = `input${without(...['checkbox', 'radio', 'range', 'file', 'color', 'submit', 'reset', 'button', 'image', 'hidden'].map((type) => `[type="${type}"]`))}`;

const table = (row, options) =>
  h(LayerCard, null, h(Table, options, h(Table.Header, options, h(Table.Row, null, h(Table.Head))), h(Table.Body, null, h(Table.Row, row, h(Table.Cell)))));
const sidebar = h(
  Sidebar.Provider,
  { defaultOpen: true },
  h(
    Sidebar,
    null,
    h(Sidebar.Header),
    h(
      Sidebar.Content,
      null,
      h(
        Sidebar.Group,
        null,
        h(Sidebar.GroupLabel, null, 'Shop'),
        h(Sidebar.Menu, null, h(Sidebar.MenuItem, null, h(Sidebar.MenuButton, { href: '#', active: true }, 'Orders', h(Sidebar.MenuBadge, null, '3')))),
      ),
    ),
    h(Sidebar.Footer),
  ),
);
const crumbs = h(Breadcrumbs, null, h(Breadcrumbs.Link, { href: '#' }, 'Home'), h(Breadcrumbs.Separator), h(Breadcrumbs.Current, null, 'Orders'));
const pages = h(Pagination, { page: 2, setPage: nothing, perPage: 10, totalCount: 100 });
const tabs = h(Tabs, { tabs: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }], value: 'a' });
const radio = h(Radio.Group, { legend: 'Status', defaultValue: 'a' }, h(Radio.Item, { value: 'a', label: 'A' }));
const field = h(Input, { label: 'Name', description: 'Help' });

// What `src/motion.css` and the script of the tabs follow. The build checks that Kumo still moves like this.
export const motion = [
  'origin-(--transform-origin) transition-[transform,scale,opacity] duration-150',
  'data-starting-style:scale-95 data-starting-style:opacity-0',
  'duration-150 data-ending-style:scale-90 data-ending-style:opacity-0 data-starting-style:scale-90 data-starting-style:opacity-0',
  'transition-[transform,opacity] duration-[450ms] ease-[cubic-bezier(0.32,0.72,0,1)]',
  'block size-3 origin-center transition-transform duration-100 ease-out',
  'transition-[height,opacity] duration-100 ease-out',
  'translate-x-(--active-tab-left) transition-all duration-200',
  'transition-[transform,rotate,opacity] duration-200',
  'SIDEBAR_ANIMATION_DURATION_MS = 250',
  'SIDEBAR_EASING = "cubic-bezier(0.77, 0, 0.175, 1)"',
];

export const parts = [
  { name: 'Text, heading 1', select: ':is(h1, .component-title)', element: () => h(Text, { variant: 'heading1' }, 'Orders') },
  { name: 'Text, heading 2', select: ':is(h2, .login h1)', element: () => h(Text, { variant: 'heading2' }, 'Orders') },
  { name: 'Text, heading 3', select: ':is(h3, dialog > header > h2)', element: () => h(Text, { variant: 'heading3' }, 'Orders') },
  {
    name: 'Button',
    select: `:is(button, .button, input:is([type="submit"], [type="reset"], [type="button"]))${PLAIN}`,
    axes: {
      variant: {
        primary: without('.outlined', '.text', '.link'),
        secondary: `.outlined:not(${danger})`,
        'secondary-destructive': `.outlined${danger}`,
        ghost: ':is(.text, .link)',
      },
      size: sizes,
    },
    element: (look) => h(Button, look, 'Save'),
    without: /emphasis|overflow-hidden/,
  },
  {
    name: 'Button, square',
    select: '.icon-button',
    axes: { size: sizes },
    element: ({ size }) => h(Button, { size, variant: 'ghost', shape: 'square', 'aria-label': 'Close' }),
  },
  {
    name: 'Badge',
    select: '.chip',
    axes: {
      variant: {
        secondary: ':is(:not([data-variant]), [data-variant="secondary"])',
        primary: '[data-variant="primary"]',
        outline: '[data-variant="outline"]',
        beta: '[data-variant="beta"]',
        success: '[data-variant="success"]',
        info: '[data-variant="info"]',
        warning: '[data-variant="warning"]',
        error: danger,
      },
    },
    element: (look) => h(Badge, look, 'Paid'),
    without: /hover/,
  },
  {
    name: 'Banner',
    select: '[role="alert"]',
    axes: { variant: { default: without('[data-variant="warning"]', danger), alert: '[data-variant="warning"]', error: danger } },
    element: (look) => h(Banner, { ...look, title: 'Saved' }),
  },
  {
    name: 'LayerCard',
    select: ':is(.card, #changelist-form)',
    element: () => h(LayerCard, null, h(LayerCard.Primary)),
    without: /^(?:flex|overflow)/,
  },
  {
    name: 'LayerCard, heading',
    select: ':is(.card > :is(header, details > summary), .card > details > summary, .fieldset-heading, .inline-heading, .card > header > :is(h2, p))',
    element: () => h(LayerCard, null, h(LayerCard.Secondary)),
    pick: /-my-2/,
    only: /^(?:text|font)/,
  },
  {
    name: 'LayerCard, body',
    select: ':is(.card > section, .card-body, #changelist-form > :is(.results, .empty))',
    element: () => h(LayerCard, null, h(LayerCard.Primary)),
    pick: /p-4 pr-3/,
    only: /^(?:bg|ring|rounded)/,
  },
  {
    name: 'Tabs',
    select: ':is(.page-tabs, [role="tablist"])',
    element: () => tabs,
    without: /isolate|relative/,
  },
  { name: 'Tabs, track', select: ':is(.page-tabs, [role="tablist"])', element: () => tabs, pick: /"track"/, only: /^bg/ },
  { name: 'Tabs, tab', select: ':is(.page-tabs > a, [role="tab"])', element: () => tabs, pick: /"tab"/ },
  {
    name: 'Tabs, indicator',
    select: ':is(.page-tabs > [aria-current="page"], [role="tab"][aria-selected="true"])',
    pseudo: '::before',
    element: () => tabs,
    pick: /"indicator"/,
    only: /^(?:bg|shadow|ring|rounded)/,
  },
  {
    name: 'Table',
    select: '.table > table',
    axes: { layout: { base: without('.compact *'), compact: '.compact *' } },
    element: () => table(),
    pick: /^<table/,
    without: /isolate|\[&_t[dh]/,
  },
  {
    name: 'Table, cells',
    select: '.table > table > * > tr > :is(th, td)',
    element: () => table(),
    pick: /^<table/,
    only: /\[&_td\]/,
  },
  {
    name: 'Table, head',
    select: '.table > table > thead > tr > :is(th, td)',
    element: () => table(),
    pick: /^<table/,
    only: /\[&_th\]/,
  },
  {
    name: 'Table, selected row',
    select: '.table > table > tbody > tr.selected',
    element: () => table({ variant: 'selected' }),
    pick: /kumo-tint/,
    only: /^bg/,
  },
  {
    name: 'Pagination, buttons',
    select: '.pages > li > :not(.button)',
    element: () => pages,
    pick: /"Next page"/,
    without: /^(?:first|last|not-first|h-full|focus)/,
  },
  { name: 'Pagination, count', select: '.paginator-count', element: () => pages, pick: /"pagination-info"/, without: /grow/ },
  { name: 'Breadcrumbs', select: '.breadcrumbs', element: () => crumbs, without: /^(?:me|min-w|overflow|grow)/ },
  { name: 'Breadcrumbs, link', select: '.breadcrumbs a', element: () => crumbs, pick: /"link"/ },
  { name: 'Breadcrumbs, current', select: '.breadcrumbs [aria-current="page"]', element: () => crumbs, pick: /aria-current/, only: /^font/ },
  {
    name: 'Link',
    select: 'a:not([class], [role], nav *, .table > table a, h1 *, h2 *, h3 *, .calendarbox *, .clockbox *, .datetimeshortcuts *)',
    element: () => h(Link, { href: '#' }, 'Edit'),
    without: /flex|items|gap|has-/,
  },
  {
    name: 'Input',
    select: `:is(${FIELDS}, textarea, select, .search-field, .affixes, .select2-selection)`,
    element: () => field,
    pick: /^<input/,
    without: /^gap/,
  },
  { name: 'Select', select: 'select:not([multiple])', element: () => h(Select, { value: 'a', items: { a: 'A' } }), pick: /"trigger"/, only: /hover|^cursor|shadow/ },
  { name: 'Label', select: ':is(.form-field > :is(label, legend, .field-label), .choices > fieldset > legend)', element: () => field, pick: /^<label/ },
  { name: 'Description', select: ':is(.help, .helptext, .timezonewarning)', element: () => field, pick: /^<p/, without: /span|basis/ },
  { name: 'Checkbox', select: 'input[type="checkbox"]:not([role="switch"])', element: () => h(Checkbox, { label: 'Active' }), pick: /role="checkbox"/, without: /^(?:mt|flex|items|justify)/ },
  { name: 'Radio', select: 'input[type="radio"]', element: () => radio, pick: /role="radio"/, without: /^(?:mt|flex|items|justify)/ },
  {
    name: 'Switch',
    select: 'input[type="checkbox"][role="switch"]',
    axes: { state: { on: ':checked', off: ':not(:checked)' } },
    element: ({ state }) => h(Switch, { 'aria-label': 'Active', checked: state === 'on', onCheckedChange: nothing }),
    pick: /role="switch"/,
    without: /^inline/,
  },
  {
    name: 'Switch, thumb',
    select: 'input[type="checkbox"][role="switch"]',
    axes: { state: { on: ':checked', off: ':not(:checked)' } },
    pseudo: '::before',
    element: ({ state }) => h(Switch, { 'aria-label': 'Active', checked: state === 'on', onCheckedChange: nothing }),
    pick: /^<div class="absolute/,
    without: /neutral-850/,
  },
  { name: 'Sidebar, heading', select: '#branding', element: () => sidebar, pick: /data-sidebar="header"/, only: /^(?:flex|items|border|px)/ },
  { name: 'Sidebar, footer', select: '.sidebar-footer', element: () => sidebar, pick: /data-sidebar="footer"/, only: /^(?:flex|items|h-|border)/ },
  { name: 'Sidebar, group', select: ':is(#nav-sidebar h3, .nav-heading)', element: () => sidebar, pick: /text-kumo-subtle/, only: /^(?:font|text)/ },
  { name: 'Sidebar, item', select: ':is(#nav-sidebar li > a, #nav-sidebar li > details > summary, #nav-sidebar .nav-text)', element: () => sidebar, pick: /data-sidebar="menu-button"/, without: /^bg|hover/ },
  { name: 'Sidebar, badge', select: '#nav-sidebar .chip:is(:not([data-variant]), [data-variant="secondary"])', element: () => sidebar, pick: /data-sidebar="menu-badge"/ },
  { name: 'Meter', select: '.progress', element: () => h(Meter, { label: 'Load', value: 40 }), pick: /bg-kumo-fill/, without: /relative/ },
  { name: 'Empty', select: '.empty', element: () => h(Empty, { title: 'None' }), without: /^(?:border|rounded|bg|flex|items)/ },
  {
    name: 'Dropdown menu',
    select: ':is([popover], .calendarbox, .clockbox, .select2-dropdown)',
    classes: ['group/menu overflow-hidden bg-kumo-control text-kumo-default outline-hidden', 'rounded-lg shadow-lg ring ring-kumo-line'],
    without: /^overflow/,
  },
  {
    name: 'Dropdown menu, item',
    select: '[role="menuitem"]',
    classes: ['relative flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-base outline-hidden select-none', 'data-highlighted:bg-kumo-tint'],
    without: /^cursor/,
  },
  {
    name: 'Dropdown menu, dangerous item',
    select: `[role="menuitem"]${danger}`,
    classes: ['text-kumo-danger data-highlighted:bg-kumo-danger/5 data-highlighted:text-kumo-danger'],
  },
  { name: 'Dropdown menu, separator', select: '[popover] hr', classes: ['-mx-1 my-1 h-px bg-kumo-hairline'] },
  {
    name: 'Dialog',
    select: '#action-dialog',
    classes: ['shadow-m ring ring-kumo-line fixed top-8 left-1/2 sm:top-16 w-full max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-4rem)] sm:max-h-[calc(100dvh-6rem)] -translate-x-1/2 overflow-x-hidden overflow-y-auto overscroll-contain rounded-xl bg-kumo-base text-kumo-default duration-150'],
    only: /^(?:ring|rounded|bg|text)/,
  },
  { name: 'Command palette', select: '#command', classes: ['flex max-h-[60vh] flex-col overflow-hidden rounded-lg bg-kumo-elevated'], without: /^flex/ },
  {
    name: 'Command palette, field',
    select: '#command > header',
    classes: ['flex items-center gap-3 bg-kumo-base px-4 py-3 focus-within:ring-2 focus-within:ring-kumo-brand'],
    without: /focus/,
  },
  {
    name: 'Command palette, results',
    select: '#command > [role="listbox"]',
    classes: ['relative min-h-0 flex-1 scroll-py-2 overflow-y-auto rounded-b-lg bg-kumo-base px-2 py-2 ring-1 ring-kumo-hairline'],
  },
  { name: 'Command palette, group', select: '#command [role="heading"]', classes: ['mb-2 px-2 pt-1 text-xs font-semibold text-kumo-subtle'] },
  { name: 'Command palette, result', select: '[role="option"]', classes: ['cursor-pointer data-[highlighted]:bg-kumo-fill'] },
  {
    name: 'Command palette, footer',
    select: '#command > footer',
    classes: ['flex items-center justify-between rounded-b-lg bg-kumo-elevated px-4 py-3 text-xs text-kumo-subtle'],
  },
];
