// Build the stylesheets from registry.json:
//   dist/index.css                  tokens, default theme, base, entrance states, recipes, controls, effects, components
//   dist/css/tokens.css             tokens + default theme + base (no recipes)
//   dist/css/themes.css             all 19 themes;  dist/css/themes/<id>.css one each
//   dist/css/fonts.css              Google Fonts import
//   dist/css/controls.css           every control
//   dist/css/effects.css            every effect (utilities, frost, float, grain, success)
//   dist/css/components/<name>.css  one component
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkg = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(pkg, 'src');
const dist = join(pkg, 'dist');
const registry = JSON.parse(readFileSync(join(pkg, 'registry.json'), 'utf8'));
const entries = Object.entries(registry.entries);

const cssOf = (entry) => entry.files.filter((file) => file.endsWith('.css'));
// @import must come first in a stylesheet, so it never goes into a concatenation.
const concat = (files) =>
  [...new Set(files)].map((file) => `/* ${file} */\n${readFileSync(join(src, file), 'utf8').trim()}\n`).join('\n');
const out = (file, css) => {
  const target = join(dist, file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, css);
};

const byKind = (kind) => entries.filter(([, entry]) => entry.kind === kind);
const index = [
  ...registry.css,
  ...byKind('recipe').flatMap(([, entry]) => cssOf(entry)),
  ...byKind('controls').flatMap(([, entry]) => cssOf(entry)),
  ...byKind('effects').flatMap(([, entry]) => cssOf(entry)),
  ...byKind('component').flatMap(([, entry]) => cssOf(entry)),
];
out('index.css', concat(index));
out('css/tokens.css', concat(registry.css.filter((file) => !file.endsWith('states.css'))));
out('css/controls.css', concat(byKind('controls').flatMap(([, entry]) => cssOf(entry))));
out('css/effects.css', concat(byKind('effects').flatMap(([, entry]) => cssOf(entry))));
for (const [name, entry] of byKind('component')) out(`css/components/${name}.css`, concat(cssOf(entry)));

const themes = readdirSync(join(src, 'css', 'themes')).filter((file) => file.endsWith('.css')).sort();
for (const file of themes) out(`css/themes/${file}`, readFileSync(join(src, 'css', 'themes', file), 'utf8'));
out('css/themes.css', concat(themes.map((file) => `css/themes/${file}`)));
out('css/fonts.css', readFileSync(join(src, 'css', 'fonts.css'), 'utf8'));

console.log(`dist/index.css ← ${index.length} files; ${themes.length} themes; ${byKind('component').length} component stylesheets`);
