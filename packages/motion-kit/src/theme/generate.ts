import {
  Hct,
  MaterialDynamicColors,
  SchemeContent,
  SchemeExpressive,
  SchemeFidelity,
  SchemeMonochrome,
  SchemeNeutral,
  SchemeTonalSpot,
  SchemeVibrant,
  argbFromHex,
  hexFromArgb,
} from '@material/material-color-utilities';
import { ROLES, type Role } from './presets';
import { themeCss, type Palette, type ThemePalettes } from './css-format';
import { registerTheme, setTheme } from './theme';

/*
 * Material 3 palettes from any colour, in the same 37 roles as Stepbro's themes.
 * Needs the optional peer @material/material-color-utilities ^0.3.0
 * (0.4.0 publishes ESM imports without extensions that Node cannot load).
 */

export type ThemeVariant = 'tonal-spot' | 'vibrant' | 'expressive' | 'neutral' | 'content' | 'fidelity' | 'monochrome';

export interface GenerateOptions {
  variant?: ThemeVariant;
  /** -1 (reduced) … 0 (standard) … 1 (high). */
  contrast?: number;
}

const SCHEMES = {
  'tonal-spot': SchemeTonalSpot,
  vibrant: SchemeVibrant,
  expressive: SchemeExpressive,
  neutral: SchemeNeutral,
  content: SchemeContent,
  fidelity: SchemeFidelity,
  monochrome: SchemeMonochrome,
} as const;

const camel = (role: string) => role.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
type Dynamic = { getArgb(scheme: unknown): number };

export function generateTheme(seed: string, { variant = 'tonal-spot', contrast = 0 }: GenerateOptions = {}): ThemePalettes {
  if (!/^#?[0-9a-f]{6}$/i.test(seed)) throw new Error(`generateTheme: seed must be a #rrggbb colour (got "${seed}")`);
  const Scheme = SCHEMES[variant];
  if (!Scheme) throw new Error(`generateTheme: unknown variant "${variant}"`);
  const source = Hct.fromInt(argbFromHex(seed.startsWith('#') ? seed : `#${seed}`));
  const palette = (dark: boolean): Palette => {
    const scheme = new Scheme(source, dark, contrast);
    const colors = MaterialDynamicColors as unknown as Record<string, Dynamic>;
    return Object.fromEntries(ROLES.map((role) => [role, hexFromArgb(colors[camel(role)].getArgb(scheme))])) as Record<Role, string>;
  };
  return { light: palette(false), dark: palette(true) };
}

export { themeCss };

/** Generate a theme from `seed`, inject it as a <style>, register and select it. */
export function applyTheme(seed: string, { id = 'custom', ...options }: GenerateOptions & { id?: string } = {}) {
  const css = themeCss(id, generateTheme(seed, options));
  let style = document.querySelector<HTMLStyleElement>(`style[data-mk-theme-style="${id}"]`);
  if (!style) {
    style = document.createElement('style');
    style.dataset.mkThemeStyle = id;
    document.head.append(style);
  }
  style.textContent = css;
  registerTheme(id);
  return setTheme(id);
}
