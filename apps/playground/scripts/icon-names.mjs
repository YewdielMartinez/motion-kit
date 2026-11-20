// Which Material Symbols the site can show, for the production build (see scripts/kit-css.mjs).
//
// The kit's `css/fonts` asks Google Fonts for the whole Material Symbols Rounded font (1.4 MB). Icons are
// ligatures named by plain text (`<span class="mk-icon">close</span>`), so a font that holds only the glyphs
// of the names the site's code mentions looks the same and weighs a few dozen KB. A name is kept when it
// appears as a word anywhere in the playground or kit sources (strings, templates, CSS `content`, docs data),
// which also covers icon names that are data. `material-symbols-names.json` is the official list
// (https://fonts.google.com/metadata/icons), committed so the build needs no network.
// Anything the page writes at run time out of pieces (`'arrow_' + side`) is NOT found: add the name to
// `ALWAYS` below. Set MK_FULL_ICON_FONT=1 to build with the complete font.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const names = new Set(JSON.parse(readFileSync(fileURLToPath(new URL('./material-symbols-names.json', import.meta.url)), 'utf8')));
const ALWAYS = ['close', 'search', 'expand_more', 'chevron_right', 'check', 'content_copy', 'arrow_upward', 'arrow_downward'];

const walk = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist' || name === '.astro' || name.startsWith('.')) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(ts|tsx|astro|css|json|mjs|md)$/.test(name) && !/material-symbols-names|posters\.json|package|registry|lock/.test(name)) out.push(full);
  }
  return out;
};

export function usedIconNames() {
  const found = new Set(ALWAYS.filter((name) => names.has(name)));
  for (const base of ['apps/playground/src', 'packages/motion-kit/src']) {
    for (const file of walk(join(root, base))) {
      for (const word of readFileSync(file, 'utf8').matchAll(/[a-z][a-z0-9_]*/g)) if (names.has(word[0])) found.add(word[0]);
    }
  }
  return [...found].sort();
}

/**
 * The kit's font URL split in two requests: the text families exactly as the kit asks for them, and the icon
 * font narrowed to `icon_names`. (One request holding both makes Google serve the text fonts from a different
 * pipeline, without the optical-size axis: DM Sans then measures about 1 % narrower.)
 */
export function fontUrls(url) {
  const icons = url.match(/&?family=Material\+Symbols\+Rounded:[^&]*/)?.[0];
  if (!icons || process.env.MK_FULL_ICON_FONT) return [url];
  const text = url.replace(icons, '');
  const iconFamily = icons.replace(/^&/, '');
  return [text, `https://fonts.googleapis.com/css2?${iconFamily}&icon_names=${usedIconNames().join(',')}&display=block`];
}
