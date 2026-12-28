// Turns the classes that Kumo gives an element into rules for the selectors of the theme.
import { renderToStaticMarkup } from 'react-dom/server';

// What only works in Kumo's markup, or is done in the theme's own styles
const LEFT_OUT = [
  /^group(?:\/|$)/,
  /^kumo-/,
  /^data-(?:ending|starting)-style/,
  /^has-\[\[data-active\]\]/,
  /group-/,
  /^data-\[state=/,
  /^before:/,
  /^after:/,
  /^\*:/,
  /^forced-colors:/,
  /sidebar-animation|sidebar-easing/,
];
// The theme also works from right to left, and native elements have native states.
const RENAMED = [
  [/^!|!$/g, ''],
  [/:!/, ':'],
  [/(^|:)-?\bp([lr])-/, (part) => part.replace(/pl-/, 'ps-').replace(/pr-/, 'pe-')],
  [/(^|:)-?\bm([lr])-/, (part) => part.replace(/ml-/, 'ms-').replace(/mr-/, 'me-')],
  [/(^|:)left-/, '$1start-'],
  [/(^|:)right-/, '$1end-'],
  [/(^|:)text-left$/, '$1text-start'],
  [/(^|:)border-l(?=-|$)/, '$1border-s'],
  [/(^|:)border-r(?=-|$)/, '$1border-e'],
  [/^data-\[?(checked|indeterminate|disabled)\]?:/, '$1:'],
  [/^\[&_t[dh]\]:/, ''],
  [/^data-\[?highlighted\]?:/, '[&:is(:hover,:focus,[aria-selected=true])]:'],
  [/^not-disabled:hover:/, 'hover:not-disabled:'],
  [/^hover:not-data-disabled:/, 'hover:'],
  [/\(--sidebar-active-bg\)/, 'kumo-tint'],
  [/\(--sidebar-bg\)/, 'kumo-base'],
  [/^link-current$/, 'decoration-current/35 dark:decoration-current/65 hover:decoration-current'],
];

const classesOf = (element, pick) => {
  const tag = renderToStaticMarkup(element).match(/<[a-z][^>]*>/g).find((text) => pick.test(text));
  if (!tag) throw new Error(`Kumo renders nothing that matches ${pick}`);
  return tag.match(/ class="([^"]*)"/)?.[1].replaceAll('&amp;', '&').replaceAll('&gt;', '>').split(' ') ?? [];
};
const translated = (names) =>
  names
    .filter((name) => name && !LEFT_OUT.some((pattern) => pattern.test(name)))
    .flatMap((name) => RENAMED.reduce((result, [from, to]) => result.replace(from, to), name).split(' '));

const combinations = (axes) =>
  Object.entries(axes).reduce(
    (all, [axis, values]) => all.flatMap((one) => Object.keys(values).map((value) => ({ ...one, [axis]: value }))),
    [{}],
  );
const subsets = (names) =>
  names.reduce((all, name) => [...all, ...all.map((one) => [...one, name])], [[]]).sort((a, b) => a.length - b.length);

// Classes that every look has go to the first rule, those of one variant or size to a rule of their own. States come
// last, so that they win over what a variant sets.
export function extract({ name, select, pseudo = '', axes = {}, element, pick = /^/, classes: known, only, without }) {
  const looks = combinations(axes).map((look) => {
    const names = known?.join(' ').split(' ') ?? classesOf(element(look), pick);
    return { look, classes: translated(names.filter((text) => (!only || only.test(text)) && !without?.test(text))) };
  });
  const rules = new Map();
  for (const text of new Set(looks.flatMap(({ classes }) => classes))) {
    const has = ({ classes }) => classes.includes(text);
    const same = (names, a, b) => names.every((axis) => a.look[axis] === b.look[axis]);
    const names = subsets(Object.keys(axes)).find((some) =>
      looks.every((a) => looks.every((b) => !same(some, a, b) || has(a) === has(b))),
    );
    const places = new Map(
      looks.filter(has).map(({ look }) => [names.map((axis) => axes[axis][look[axis]]).join(''), names.length]),
    );
    const isState = /^[^[(]*:/.test(text) || text.startsWith('[&');
    for (const [suffix, depth] of places) {
      // Nothing but the element itself can say that the page is dark: no selector may follow a pseudo-element.
      const dark = Boolean(pseudo) && text.startsWith('dark:');
      const key = JSON.stringify([Number(isState), depth, suffix, dark]);
      rules.set(key, [...(rules.get(key) ?? []), dark ? text.slice('dark:'.length) : text]);
    }
  }
  const order = [...rules].map(([key, classes]) => [JSON.parse(key), classes]);
  order.sort(([a], [b]) => a[0] - b[0] || a[1] - b[1]);
  const text = order.map(([[isState, , suffix, dark], classes]) => {
    const rule = `@apply ${classes.join(' ')};`;
    const nested = `&${suffix && `:where(${suffix})`}${dark ? ':where([data-mode="dark"] *)' : ''}${pseudo}`;
    if (nested !== '&') return `  ${nested} {\n    ${rule}\n  }`;
    // esbuild moves the rules of a bare `&` to the end, where they would win over those of the variants.
    return isState ? `  &:where(*) {\n    ${rule}\n  }` : `  ${rule}`;
  });
  return `/* ${name} */\n:where(${select}) {\n${text.join('\n')}\n}`;
}
