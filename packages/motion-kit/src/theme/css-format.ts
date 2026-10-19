import { ROLES, type Role } from './presets';

export type Palette = Record<Role, string>;
export interface ThemePalettes {
  light: Palette;
  dark: Palette;
}

function block(selectors: string[], scheme: 'light' | 'dark', palette: Palette, indent = '') {
  const lines = [`${indent}${selectors.join(`,\n${indent}`)} {`, `${indent}  color-scheme: ${scheme};`];
  for (const role of ROLES) lines.push(`${indent}  --md-sys-color-${role}: ${palette[role]};`);
  lines.push(`${indent}}`);
  return lines.join('\n');
}

/**
 * A theme's stylesheet: light on `[data-mk-theme="<id>"]`, dark when the element
 * or an ancestor has `data-mk-mode="dark"`, and dark under the system's dark
 * scheme unless the page forces light. Same format as css/themes/*.css
 * (scripts/import-themes.mjs keeps a copy of this function; a test checks they agree).
 */
export function themeCss(id: string, { light, dark }: ThemePalettes): string {
  const self = `[data-mk-theme="${id}"]`;
  return [
    block([self], 'light', light),
    block([`${self}[data-mk-mode="dark"]`, `[data-mk-mode="dark"] ${self}`], 'dark', dark),
    '@media (prefers-color-scheme: dark) {',
    block([`:root:not([data-mk-mode="light"])${self}`, `:root:not([data-mk-mode="light"]) ${self}`], 'dark', dark, '  '),
    '}',
    '',
  ].join('\n');
}
