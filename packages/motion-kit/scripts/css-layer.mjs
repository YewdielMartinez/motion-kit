// The kit's cascade layer. The sheets under dist/css/layered/ (and dist/css/layered.css) are the
// usual ones wrapped in it, so any unlayered rule of the app wins over the kit without
// !important or a fight over specificity.

export const LAYER = 'motion-kit';

/** A sheet inside the kit's layer. @import cannot go in a layer block, so it never does. */
export function layered(css) {
  if (/^\s*@import\b/m.test(css)) throw new Error('@import cannot be wrapped in a layer');
  return `@layer ${LAYER} {\n${css.trim()}\n}\n`;
}

/** Where the layered copy of a built sheet goes: index.css → css/layered.css, css/x.css → css/layered/x.css. */
export function layeredPath(file) {
  if (file === 'index.css') return 'css/layered.css';
  if (!file.startsWith('css/')) throw new Error(`not a stylesheet under css/: ${file}`);
  return `css/layered/${file.slice('css/'.length)}`;
}
