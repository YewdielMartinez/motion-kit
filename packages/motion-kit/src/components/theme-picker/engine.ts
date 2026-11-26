import { gsap, registerMotion } from '../../core/gsap';
import { entrances } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';
import { flowInPalette } from '../../motion/entrances';
import { THEMES } from '../../theme/presets';
import { THEME_EVENT, getTheme, setTheme } from '../../theme/theme';

/*
 * theme picker: colour balls pop in (scale .5, blur 4, 10 ms apart);
 * a ball rounds into a squircle on hover and into a rounded square when chosen
 * (0.5 s, cubic(.38,.49,0,1.5)), with two blurred lights drifting inside.
 * Clicking one applies the theme (setTheme); external changes keep it in sync.
 */

export interface ThemePickerOptions {
  /** Theme ids to show, in order. Default: visible presets, or all with showHidden. */
  themes?: string[];
  showHidden?: boolean;
  labels?: { group?: string };
  /**
   * The balls pop in when it is created (default), except inside a <dialog> (a menu or dialog panel), where the
   * surface growing is the entrance and the panel would replay the balls on every open.
   */
  animateIn?: boolean;
  onChange?: (id: string) => void;
}

export interface ThemePickerInstance extends Instance {
  select(id: string): void;
}

export function createThemePicker(root: HTMLElement | null, options: ThemePickerOptions = {}): ThemePickerInstance {
  if (!root) {
    warnOnce('theme-picker: missing root');
    return inert({ select() {} });
  }
  registerMotion();
  const scope = createScope();
  const ctx = gsap.context(() => {});
  const generated: HTMLElement[] = [];

  let swatches = [...root.querySelectorAll<HTMLElement>('[data-mk-swatch]')];
  if (!swatches.length) {
    const byId = new Map(THEMES.map((theme) => [theme.id as string, theme]));
    const ids = options.themes ?? THEMES.filter((theme) => options.showHidden || !theme.hidden).map((theme) => theme.id);
    for (const id of ids) {
      const theme = byId.get(id);
      if (!theme) {
        warnOnce(`theme-picker: unknown theme "${id}"`);
        continue;
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'mk-swatch';
      button.dataset.mkSwatch = theme.id;
      button.title = theme.name;
      button.setAttribute('aria-label', theme.name);
      button.style.setProperty('--mk-swatch', theme.seed);
      root.append(button);
      generated.push(button);
    }
    swatches = generated;
  }

  scope.attr(root, 'role', 'group');
  if (!root.hasAttribute('aria-label')) scope.attr(root, 'aria-label', options.labels?.group ?? 'Tema');

  const sync = () => {
    const current = getTheme().id;
    for (const swatch of swatches) scope.attr(swatch, 'aria-pressed', String(swatch.dataset.mkSwatch === current));
  };
  const select = (id: string) => {
    setTheme(id);
    options.onChange?.(id);
  };

  scope.on(root, 'click', (event) => {
    const swatch = (event.target as Element | null)?.closest<HTMLElement>('[data-mk-swatch]');
    if (swatch && root.contains(swatch) && swatch.dataset.mkSwatch) select(swatch.dataset.mkSwatch);
  });
  scope.on(document, THEME_EVENT, sync);
  sync();
  const animateIn = options.animateIn ?? !root.closest('dialog');
  if (animateIn && entrances()) ctx.add(() => flowInPalette(swatches));
  root.dataset.mkReady = '';

  return {
    select,
    destroy() {
      scope.dispose();
      ctx.revert();
      for (const button of generated.splice(0)) button.remove();
      delete root.dataset.mkReady;
    },
  };
}
