import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';

/*
 * spencergabor.com colour picker, generalised: options fan out in an arc from a
 * round toggle (CSS trig on --mk-i), elastic, 50 ms apart. Closed options are
 * `inert`, so they are skipped by Tab and screen readers.
 */

export interface RadialMenuOptions {
  /** Distance of the options from the toggle (any CSS length). */
  radius?: string;
  /** Angle of the first option, radians (π/2 → left, 0 → down). */
  startAngle?: number;
  /** Angle between options, radians. */
  spacing?: number;
  closeOnOutside?: boolean;
  onToggle?: (open: boolean) => void;
}

export interface RadialMenuInstance extends Instance {
  open(): void;
  close(): void;
  toggle(): void;
  readonly isOpen: boolean;
}

const noop = { open() {}, close() {}, toggle() {}, isOpen: false };

export function createRadialMenu(root: HTMLElement | null, options: RadialMenuOptions = {}): RadialMenuInstance {
  const toggleEl = root?.querySelector<HTMLElement>('[data-mk-toggle]');
  const items = root ? [...root.querySelectorAll<HTMLElement>('[data-mk-item]')] : [];
  if (!root || !toggleEl || !items.length) {
    warnOnce('radial-menu: needs a [data-mk-toggle] and at least one [data-mk-item]');
    return inert(noop);
  }
  const scope = createScope();

  // Remember what we overwrite so destroy() can put it back.
  const expandedBefore = toggleEl.getAttribute('aria-expanded');
  const inertBefore = items.map((item) => item.hasAttribute('inert'));
  const vars: Array<[string, string | undefined]> = [
    ['--mk-radius', options.radius],
    ['--mk-start', options.startAngle?.toString()],
    ['--mk-spacing', options.spacing?.toString()],
  ];
  vars.forEach(([name, value]) => value !== undefined && root.style.setProperty(name, value));
  items.forEach((item, i) => item.style.setProperty('--mk-i', String(i)));

  let open = false;
  const set = (next: boolean) => {
    open = next;
    root.toggleAttribute('data-mk-open', open);
    toggleEl.setAttribute('aria-expanded', String(open));
    items.forEach((item) => (item.inert = !open));
    options.onToggle?.(open);
  };
  set(false);

  scope.on(toggleEl, 'click', () => set(!open));
  scope.on(root, 'keydown', (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !open) return;
    set(false);
    toggleEl.focus();
  });
  if (options.closeOnOutside ?? true) {
    scope.on(document, 'pointerdown', (e: PointerEvent) => {
      if (open && !root.contains(e.target as Node)) set(false);
    });
  }
  root.dataset.mkReady = '';

  scope.add(() => {
    root.removeAttribute('data-mk-open');
    delete root.dataset.mkReady;
    if (expandedBefore === null) toggleEl.removeAttribute('aria-expanded');
    else toggleEl.setAttribute('aria-expanded', expandedBefore);
    items.forEach((item, i) => {
      item.inert = inertBefore[i]!;
      item.style.removeProperty('--mk-i');
      if (!item.getAttribute('style')) item.removeAttribute('style');
    });
    vars.forEach(([name]) => root.style.removeProperty(name));
    if (!root.getAttribute('style')) root.removeAttribute('style');
  });

  return {
    open: () => set(true),
    close: () => set(false),
    toggle: () => set(!open),
    get isOpen() {
      return open;
    },
    destroy: () => scope.dispose(),
  };
}
