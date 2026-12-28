// Kumo's tokens, as Tailwind's theme. Its second copy of them, for elements with `data-theme`, is left out: Django
// writes the chosen colour scheme into that attribute.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Two of the colours of text are too light on Kumo's grey surfaces.
const READABLE = [
  ['--text-color-kumo-subtle', 'var(--color-neutral-500, oklch(55.6% 0 0))', 'var(--color-kumo-neutral-550, oklch(52% 0 0))'],
  ['--text-color-kumo-warning', 'oklch(59.7% 0.144 57.5)', 'oklch(54% 0.144 57.5)'],
];

function blocks(folder, name) {
  const found = readFileSync(join(folder, name), 'utf8').match(/@theme \{[^}]*\}/g).join('\n\n');
  return READABLE.reduce((css, [token, from, to]) => {
    const start = css.indexOf(`${token}:`);
    if (start < 0) return css;
    const end = css.indexOf(';', start);
    const old = css.slice(start, end);
    if (!old.includes(from)) throw new Error(`${token} is another colour in Kumo now, look at it again: ${old}`);
    return css.slice(0, start) + old.replace(from, to) + css.slice(end);
  }, found);
}

// Texts grow with the size that somebody has chosen in the browser.
const inRem = (css) => css.replace(/(--text-\w+): (\d+)px;/g, (_, name, size) => `${name}: ${size / 16}rem;`);

export const tokens = (folder) =>
  inRem([blocks(folder, 'kumo-binding.css'), blocks(folder, 'theme-kumo.css')].join('\n\n'));

// The lightness of the tokens that are grey: `{ 'color-kumo-canvas': [98.75, 10], ... }`, for the light and the dark
// scheme. White and what is transparent has none.
export function greys(folder) {
  const found = {};
  const pairs = /--([\w-]+):\s*light-dark\(\s*(var\([^)]*\)\)|[^,]*),\s*(var\([^)]*\)\)|[^;]*)\s*\);/g;
  for (const [, name, light, dark] of blocks(folder, 'theme-kumo.css').matchAll(pairs)) {
    const pair = [light, dark].map((value) => Number(value.match(/neutral-\d+,\s*oklch\(([\d.]+)%/)?.[1]) || null);
    if (pair.some(Boolean)) found[name] = pair;
  }
  return found;
}
