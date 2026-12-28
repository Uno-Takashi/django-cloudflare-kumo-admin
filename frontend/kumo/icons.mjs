// The icons of Phosphor, which Kumo uses: the regular ones by their name, the bold and the filled ones with "bold" or
// "fill" at the end. Each is what stands between <svg> and </svg>.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export function readIcons(folder) {
  const icons = {};
  for (const weight of ['regular', 'bold', 'fill']) {
    for (const file of readdirSync(join(folder, weight)).sort()) {
      const svg = readFileSync(join(folder, weight, file), 'utf8');
      icons[file.replace('.svg', '').replaceAll('-', '')] = svg.replace(/^.*?<svg[^>]*>|<\/svg>\s*$/gs, '');
    }
  }
  return Object.fromEntries(Object.entries(icons).sort(([a], [b]) => (a < b ? -1 : 1)));
}
