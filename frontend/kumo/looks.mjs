// Components of Kumo and the same parts of this theme, as two pages. A browser test compares their pictures.
import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import {
  Badge, Banner, Breadcrumbs, Button, Checkbox, Input, InputArea, LayerCard, Link, Meter, Radio, Sidebar, Switch, Table, Tabs, Text,
} from '@cloudflare/kumo';
import { Info, Pencil, Plus, X } from '@phosphor-icons/react';

const nothing = () => {};
const ICONS = { sm: 16, base: 18, lg: 20 };
const row = (...items) => h('div', { className: 'specimen-row' }, ...items);
const ROW = (...items) => `<div class="specimen-row">${items.join('')}</div>`;
const variant = (name) => (name ? ` data-variant="${name}"` : '');
const FIELD = (control, more = '') => `<div class="form-field"><label for="f">Title</label><div class="control">${control}</div>${more}</div>`;
const LABELLED = (attributes) => `<div class="choices"><label><input ${attributes}> Active</label></div>`;

function specimensWith(icon) {
  const buttons = (look, css) => [
    row(h(Button, { variant: look }, 'Save'), h(Button, { variant: look, disabled: true }, 'Save')),
    ROW(`<button type="button"${css}>Save</button>`, `<button type="button"${css} disabled>Save</button>`),
  ];
  const badges = [['secondary', ''], ['primary', 'primary'], ['outline', 'outline'], ['success', 'success'], ['info', 'info'], ['warning', 'warning'], ['error', 'danger']];
  return {
    'button-primary': buttons('primary', ''),
    'button-destructive': buttons('destructive', ' data-variant="danger"'),
    'button-secondary': buttons('secondary', ' class="outlined"'),
    'button-secondary-destructive': buttons('secondary-destructive', ' class="outlined" data-variant="danger"'),
    'button-ghost': buttons('ghost', ' class="text"'),
    'button-sizes': [
      row(...['sm', 'base', 'lg'].map((size) => h(Button, { key: size, size, variant: 'secondary' }, 'Save'))),
      ROW('<button class="outlined small">Save</button>', '<button class="outlined">Save</button>', '<button class="outlined large">Save</button>'),
    ],
    'button-icon': [
      row(h(Button, { variant: 'secondary', icon: Plus }, 'Add')),
      ROW(`<button type="button" class="outlined">${icon('plus')}Add</button>`),
    ],
    'icon-button': [
      row(...['sm', 'base', 'lg'].map((size) => h(Button, { key: size, size, variant: 'ghost', shape: 'square', icon: h(X, { size: ICONS[size] }), 'aria-label': 'Close' }))),
      ROW(...['small', '', 'large'].map((size) => `<button type="button" class="icon-button ${size}">${icon('x')}</button>`)),
    ],
    badge: [
      row(...badges.map(([name]) => h(Badge, { key: name, variant: name }, 'Paid'))),
      ROW(...badges.map(([, name]) => `<span class="chip"${variant(name)}>Paid</span>`)),
    ],
    ...Object.fromEntries(
      Object.entries({ default: 'info', alert: 'warning', error: 'danger' }).map(([look, name]) => [
        `banner-${name}`,
        [
          h(Banner, { variant: look, icon: h(Info), title: 'The book was saved.' }),
          `<div role="alert"${variant(name)}>${icon('info')}<strong>The book was saved.</strong></div>`,
        ],
      ]),
    ),
    input: [
      h(Input, { label: 'Title', description: 'As on the cover', defaultValue: 'Emma' }),
      FIELD('<input id="f" value="Emma">', '<div class="help">As on the cover</div>'),
    ],
    'input-area': [h(InputArea, { label: 'Title', defaultValue: 'Emma\nWoodhouse', rows: 3 }), FIELD('<textarea id="f" rows="3">Emma\nWoodhouse</textarea>')],
    checkbox: [
      h('div', { className: 'specimen-stack' }, h(Checkbox, { label: 'Active', checked: true }), h(Checkbox, { label: 'Active' })),
      `<div class="specimen-stack">${LABELLED('type="checkbox" checked')}${LABELLED('type="checkbox"')}</div>`,
    ],
    radio: [
      h(Radio.Group, { legend: 'Status', defaultValue: 'a' }, h(Radio.Item, { value: 'a', label: 'New' }), h(Radio.Item, { value: 'b', label: 'Paid' })),
      '<fieldset class="form-field"><legend>Status</legend><div class="control"><div class="choices"><label><input type="radio" name="a" checked> New</label><label><input type="radio" name="a"> Paid</label></div></div></fieldset>',
    ],
    switch: [
      row(h(Switch, { 'aria-label': 'Active', checked: true, onCheckedChange: nothing }), h(Switch, { 'aria-label': 'Active', checked: false, onCheckedChange: nothing })),
      ROW('<input type="checkbox" role="switch" checked>', '<input type="checkbox" role="switch">'),
    ],
    tabs: [
      row(h(Tabs, { tabs: [{ value: 'a', label: 'Book' }, { value: 'b', label: 'Sale' }], value: 'a' })),
      '<div role="tablist"><button type="button" role="tab" aria-selected="true">Book</button><button type="button" role="tab" aria-selected="false">Sale</button></div>',
    ],
    table: [
      h(
        LayerCard,
        null,
        h(
          Table,
          null,
          h(Table.Header, null, h(Table.Row, null, h(Table.Head, null, 'Title'), h(Table.Head, null, 'Price'))),
          h(
            Table.Body,
            null,
            h(Table.Row, { variant: 'selected' }, h(Table.Cell, null, 'Emma'), h(Table.Cell, null, '10.00')),
          ),
        ),
      ),
      '<div class="card"><div class="table card-body"><table><thead><tr><th>Title</th><th>Price</th></tr></thead><tbody><tr class="selected"><td>Emma</td><td>10.00</td></tr></tbody></table></div></div>',
    ],
    card: [
      h(LayerCard, null, h(LayerCard.Secondary, null, 'Revenue'), h(LayerCard.Primary, null, 'All orders')),
      '<div class="card"><header><h2>Revenue</h2></header><section>All orders</section></div>',
    ],
    breadcrumbs: [
      h(Breadcrumbs, null, h(Breadcrumbs.Link, { href: '#' }, 'Home'), h(Breadcrumbs.Separator), h(Breadcrumbs.Current, null, 'Books')),
      '<nav><ol class="breadcrumbs"><li><a href="#">Home</a></li><li aria-current="page">Books</li></ol></nav>',
    ],
    link: [h('p', null, h(Link, { href: '#' }, 'How we count')), '<p><a href="#">How we count</a></p>'],
    headings: [
      h('div', null, ...[1, 2, 3].map((level) => h(Text, { key: level, variant: `heading${level}`, as: `h${level}` }, 'Orders'))),
      '<div><h1>Orders</h1><h2>Orders</h2><h3>Orders</h3></div>',
    ],
    meter: [
      h('div', { className: 'specimen-meter' }, h(Meter, { label: 'Load', value: 40 })),
      '<div class="progress" role="progressbar" aria-label="Load" data-tone="primary"><svg width="100%" height="100%" aria-hidden="true"><rect width="40%" height="100%" rx="4"></rect></svg></div>',
    ],
    sidebar: [
      h(
        Sidebar.Provider,
        { defaultOpen: true },
        h(
          'div',
          { className: 'group/sidebar specimen-sidebar' },
          h(
            Sidebar.Group,
            null,
            h(Sidebar.GroupLabel, null, 'Library'),
            h(
              Sidebar.Menu,
              null,
              h(Sidebar.MenuItem, null, h(Sidebar.MenuButton, { href: '#', active: true, icon: Pencil }, 'Books')),
              h(Sidebar.MenuItem, null, h(Sidebar.MenuButton, { href: '#', icon: Plus }, 'Authors')),
            ),
          ),
        ),
      ),
      `<nav id="nav-sidebar"><div role="group"><h3>Library</h3><ul><li><a href="#" aria-current="page">${icon('pencil')}<span>Books</span></a></li><li><a href="#">${icon('plus')}<span>Authors</span></a></li></ul></div></nav>`,
    ],
  };
}

const LAYOUT = `
  body { margin: 0; background-color: var(--color-kumo-canvas); color: var(--text-color-kumo-default); font: 14px/1.5 Inter, sans-serif; -webkit-font-smoothing: antialiased; }
  [data-specimen] { box-sizing: border-box; inline-size: 34rem; padding: 1.5rem; }
  .specimen-row { display: flex; align-items: center; gap: 0.5rem; }
  .specimen-stack { display: grid; gap: 0.5rem; }
`;
const REAL = `
  .specimen-meter > * > :first-child { display: none; }
  [data-sidebar-wrapper] { min-block-size: 0; }
  .specimen-sidebar { inline-size: 100%; }
`;
const OWN = `
  #nav-sidebar { padding: 0; margin: 0; }
`;

const page = (title, head, body) =>
  `<!DOCTYPE html>\n<html lang="en" data-mode="light">\n<head>\n<meta charset="utf-8">\n<title>${title}</title>\n${head}\n</head>\n<body>\n${body}\n</body>\n</html>\n`;

// The page with the real components, and the one with the theme
export async function looks({ icons, stylesheet, fonts, compiled }) {
  const specimens = specimensWith((name) => `<svg class="icon" viewBox="0 0 256 256" aria-hidden="true">${icons[name]}</svg>`);
  const sections = (part) =>
    Object.entries(specimens)
      .map(([name, pair]) => `<section data-specimen="${name}">${part(pair)}</section>`)
      .join('\n');
  const real = sections(([element]) => renderToString(element));
  const classes = [...new Set([...real.matchAll(/class="([^"]*)"/g)].flatMap(([, names]) => names.replaceAll('&amp;', '&').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&#x27;', "'").split(/\s+/)))];
  return {
    'kumo.html': page('Kumo', `<style>\n${fonts}\n${await compiled(classes)}\n${LAYOUT}${REAL}</style>`, real),
    'theme.html': page('The theme', `<link rel="stylesheet" href="${stylesheet}">\n<style>${LAYOUT}${OWN}</style>`, sections(([, html]) => html)),
  };
}
