// Builds everything under src/kumo_admin/static/kumo_admin that is not written by hand, the styles and tokens that come
// from Kumo, the icon data, the colours and the licence notices. `--check` fails when the committed files differ from a
// fresh build.
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile } from '@tailwindcss/node';
import { transform } from 'esbuild';
import { extract } from './kumo/extract.mjs';
import { readIcons } from './kumo/icons.mjs';
import { looks } from './kumo/looks.mjs';
import { motion, parts } from './kumo/parts.mjs';
import { greys, tokens } from './kumo/tokens.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const modules = join(here, 'node_modules');
const root = join(here, '..');
const PACKAGE = 'src/kumo_admin';
const STATIC = `${PACKAGE}/static/kumo_admin`;
const KUMO = join(modules, '@cloudflare/kumo');
const check = process.argv.includes('--check');
const out = check ? mkdtempSync(join(tmpdir(), 'kumo-admin-')) : root;
const written = [];
// Folders without files that are written by hand
const BUILT = [`${STATIC}/fonts`, `${STATIC}/img`, 'frontend/src/generated', 'tests/e2e/looks'];
const GENERATED = 'frontend/src/generated';

const target = (path) => {
  const file = join(out, path);
  mkdirSync(dirname(file), { recursive: true });
  written.push(path);
  return file;
};
const compiled = async (css, classes = []) => {
  const compiler = await compile(css, { base: join(out, 'frontend/src'), onDependency() {} });
  const { code } = await transform(compiler.build(classes), { loader: 'css', minify: true, target: 'esnext' });
  return code;
};

// Kumo's classes as rules for the selectors of the theme. The files are in the repository, so that an update of Kumo
// shows what it changes.
function extractStyles() {
  const chunks = join(KUMO, 'dist/chunks');
  const code = readdirSync(chunks).filter((file) => file.endsWith('.js')).map((file) => readFileSync(join(chunks, file), 'utf8')).join('');
  const unknown = [...motion, ...parts.flatMap(({ classes = [] }) => classes)].filter((classes) => !code.includes(classes));
  if (unknown.length) throw new Error(`Kumo no longer has these, look at the parts that use them:\n${unknown.join('\n')}`);
  for (const [name, css] of [
    ['kumo', parts.map(extract).join('\n\n')],
    ['tokens', tokens(join(KUMO, 'dist/styles'))],
  ]) {
    writeFileSync(target(`${GENERATED}/${name}.css`), `/* Taken from Kumo by frontend/build.mjs; do not edit. */\n${css}\n`);
  }
}

async function buildStylesheet() {
  const source = join(here, 'src');
  if (check) {
    for (const file of readdirSync(source).filter((name) => name.endsWith('.css'))) {
      copyFileSync(join(source, file), join(out, 'frontend/src', file));
    }
  }
  const css = await compiled(`@import "${join(modules, 'tailwindcss/theme.css')}" layer(theme);\n${readFileSync(join(source, 'kumo-admin.css'), 'utf8')}`);
  writeFileSync(target(`${STATIC}/css/kumo-admin.css`), css);
}

// Inter, one file for each script. A browser loads only what a page needs.
const FONT = '@fontsource-variable/inter';
function buildFonts() {
  const faces = readFileSync(join(modules, FONT, 'wght.css'), 'utf8').match(/@font-face \{[^}]*\}/g);
  const css = faces.map((face) => {
    const file = face.match(/files\/([\w-]+\.woff2)/)[1];
    const name = file.replace('-wght-normal', '');
    copyFileSync(join(modules, FONT, 'files', file), target(`${STATIC}/fonts/${name}`));
    return face
      .replace("'Inter Variable'", 'Inter')
      .replace(`url(./files/${file}) format('woff2-variations')`, `url("../fonts/${name}") format("woff2")`);
  });
  writeFileSync(target(`${GENERATED}/fonts.css`), `/* Built by frontend/build.mjs; do not edit. */\n${css.join('\n\n')}\n`);
}

function buildIcons() {
  const icons = readIcons(join(modules, '@phosphor-icons/core/assets'));
  writeFileSync(target(`${PACKAGE}/data/icons.json`), `${JSON.stringify(icons).replaceAll('","', '",\n"')}\n`);
  return icons;
}

// Scripts from their packages. The source maps are not shipped, and `ManifestStaticFilesStorage` fails on a reference
// to a missing file.
function copyScripts() {
  const script = readFileSync(join(modules, 'chart.js/dist/chart.umd.min.js'), 'utf8').replace(/\n\/\/# sourceMappingURL=.*\s*$/, '');
  writeFileSync(target(`${STATIC}/js/chart.umd.min.js`), `${script.trimEnd()}\n`);
}

// Pictures for markup that only CSS can reach. Their colours fit light and dark pages.
function buildPictures(icons) {
  const grey = '#757575';
  for (const [name, icon, colour] of [
    ['yes', 'checkcirclefill', '#009966'],
    ['no', 'xcirclefill', '#e7000b'],
    ['unknown', 'question', grey],
    ['calendar', 'calendarblank', grey],
    ['clock', 'clock', grey],
    ['search', 'magnifyingglass', grey],
    ['left', 'caretleft', grey],
    ['right', 'caretright', grey],
    ['down-bold', 'caretdownbold', grey],
    ['x', 'x', grey],
    ['right-bold', 'caretrightbold', grey],
    ['add', 'plus', grey],
    ['change', 'pencilsimple', grey],
    ['delete', 'trash', grey],
    ['view', 'eye', grey],
    ['select', 'caretupdown', grey],
    ['check', 'checkbold', '#fff'],
    ['check-dark', 'checkbold', '#171717'],
    ['minus', 'minusbold', '#fff'],
    ['minus-dark', 'minusbold', '#171717'],
  ]) {
    writeFileSync(
      target(`${STATIC}/img/${name}.svg`),
      `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 256 256" fill="${colour}">${icons[icon]}</svg>\n`,
    );
  }
}

// Tailwind's colours for THEME_ACCENT, and Kumo's greys for THEME_BASE.
function buildPalettes() {
  const palettes = {};
  const theme = readFileSync(join(modules, 'tailwindcss/theme.css'), 'utf8');
  for (const [, name, step, value] of theme.matchAll(/--color-([a-z]+)-(\d+): ([^;]+);/g)) (palettes[name] ??= {})[step] = value;
  const python = (rows) => rows.map((row) => `    ${row},\n`).join('');
  const scales = Object.entries(palettes).map(([name, scale]) => {
    const steps = Object.entries(scale).map(([step, value]) => `        "${step}": "${value}",\n`);
    return `"${name}": {\n${steps.join('')}    }`;
  });
  const neutrals = Object.entries(greys(join(KUMO, 'dist/styles'))).map(([name, pair]) => `"${name}": (${pair.map((value) => value ?? 'None').join(', ')})`);
  writeFileSync(
    target(`${PACKAGE}/domain/_palettes.py`),
    `"""Tailwind's colours and Kumo's greys. Generated by frontend/build.mjs; do not edit."""

PALETTES: dict[str, dict[str, str]] = {
${python(scales)}}

# The lightness of each grey, in the light and in the dark scheme
NEUTRALS: dict[str, tuple[float | None, float | None]] = {
${python(neutrals)}}
`,
  );
}

// Pages for the test that compares the theme with the real components
async function buildLooks(icons) {
  const fonts = readFileSync(join(out, `${GENERATED}/fonts.css`), 'utf8').replaceAll('../fonts/', '/static/kumo_admin/fonts/');
  const kumo = `@import "${join(modules, 'tailwindcss/index.css')}" source(none);\n@import "${join(KUMO, 'dist/styles/kumo.css')}";\n@custom-variant dark (&:where([data-mode="dark"], [data-mode="dark"] *));`;
  const pages = await looks({ icons, stylesheet: '/static/kumo_admin/css/kumo-admin.css', fonts, compiled: (classes) => compiled(kumo, classes) });
  for (const [name, html] of Object.entries(pages)) writeFileSync(target(`tests/e2e/looks/${name}`), html);
}

// The licences of everything that is copied or compiled into the package.
function buildNotices() {
  const ofPackage = (name) => {
    const { version } = JSON.parse(readFileSync(join(modules, name, 'package.json'), 'utf8'));
    const file = readdirSync(join(modules, name)).find((file) => /^licen[cs]e/i.test(file));
    return [version, join(modules, name, file)];
  };
  const notices = [
    ['Kumo', 'the stylesheet', ...ofPackage('@cloudflare/kumo')],
    ['Tailwind CSS', 'the stylesheet and of the colours', ...ofPackage('tailwindcss')],
    ['Phosphor Icons', 'the icons', ...ofPackage('@phosphor-icons/core')],
    ['Inter', 'the fonts', ...ofPackage(FONT)],
    ['Django', 'the templates', '', join(here, 'licenses/django.txt')],
    ['Chart.js', '`chart.umd.min.js`', ...ofPackage('chart.js')],
    ['@kurkle/color', '`chart.umd.min.js`', ...ofPackage('@kurkle/color')],
  ].map(
    ([name, used, version, file]) =>
      `## ${`${name} ${version}`.trim()}\n\nPart of ${used}.\n\n\`\`\`text\n${readFileSync(file, 'utf8').replaceAll('\r\n', '\n').trim()}\n\`\`\`\n`,
  );
  writeFileSync(
    target('THIRD_PARTY_NOTICES.md'),
    `# Third-party notices\n\nThe package contains code and data from these projects. Generated by frontend/build.mjs.\n\n${notices.join('\n')}`,
  );
}

function failIfStale() {
  const stale = written.filter(
    (path) => !existsSync(join(root, path)) || !readFileSync(join(root, path)).equals(readFileSync(join(out, path))),
  );
  rmSync(out, { recursive: true, force: true });
  for (const folder of BUILT) {
    const paths = readdirSync(join(root, folder)).map((name) => `${folder}/${name}`);
    stale.push(...paths.filter((path) => !written.includes(path)).map((path) => `${path} (not built any more, delete it)`));
  }
  if (stale.length) {
    console.error(`Out of date, run "npm --prefix frontend run build":\n${stale.join('\n')}`);
    process.exit(1);
  }
}

buildFonts();
extractStyles();
await buildStylesheet();
const icons = buildIcons();
copyScripts();
buildPictures(icons);
buildPalettes();
await buildLooks(icons);
buildNotices();
if (check) failIfStale();
console.log(`${check ? 'Checked' : 'Built'} ${written.length} files, ${Object.keys(icons).length} icons.`);
