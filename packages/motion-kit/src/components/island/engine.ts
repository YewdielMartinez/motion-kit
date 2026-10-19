import { gsap, registerMotion } from '../../core/gsap';
import { entrances, reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { TIMING } from '../../core/timing';
import { inert, warnOnce, type Instance } from '../../core/types';

/*
 * iyo.ai's floating navbar: a frosted glass pill centred at the top that grows
 * into a rounded panel (CSS grid rows 0fr → 1fr, 0.6 s cubic-bezier(.625,.05,0,1),
 * 0.125 s late; radius 3em → 2em) while the page behind darkens to .4 and the
 * panel's rows rise in 0.15 s + 0.025 s apart. Several triggers share the shell:
 * the same one closes, another switches straight to its panel. Escape, the
 * backdrop, a link inside and scrolling after a wheel/touch close it. On load it
 * drops in from −300 % over 1.8 s.
 *
 * Markup: [data-mk-island-toggle="name"] buttons, [data-mk-island-panel="name"]
 * sections, [data-mk-island-item] rows, [data-mk-island-close] backdrop,
 * .mk-island__shell and .mk-island__cta (hidden while open).
 */

export interface IslandOptions {
  /** Drop in from above on load (true), wait for ready() ('manual') or not at all. */
  entrance?: boolean | 'manual';
  /** Close when the page scrolls after a wheel or touch (iyo). */
  closeOnScroll?: boolean;
  /** Close when a link inside a panel is followed. */
  closeOnNavigate?: boolean;
  /** Focus the first control of the panel that opens. */
  focusOnOpen?: boolean;
  /** The open panel's name, or null when it closes. */
  onChange?: (active: string | null) => void;
}

export interface IslandInstance extends Instance {
  open(name?: string): void;
  close(returnFocus?: boolean): void;
  toggle(name?: string): void;
  /** Play the entrance (entrance: 'manual'). */
  ready(): void;
  readonly active: string | null;
}

let sequence = 0;
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function createIsland(root: HTMLElement | null, options: IslandOptions = {}): IslandInstance {
  const shell = root?.querySelector<HTMLElement>('.mk-island__shell') ?? null;
  const panels = root ? [...root.querySelectorAll<HTMLElement>('[data-mk-island-panel]')] : [];
  if (!root || !shell || !panels.length) {
    warnOnce('island: needs .mk-island__shell and at least one [data-mk-island-panel]');
    return inert({ open() {}, close() {}, toggle() {}, ready() {}, active: null });
  }
  const t = TIMING.island;
  const { entrance = true, closeOnScroll = true, closeOnNavigate = true, focusOnOpen = true, onChange } = options;
  registerMotion();
  const scope = createScope();
  const toggles = [...root.querySelectorAll<HTMLElement>('[data-mk-island-toggle]')];
  const cta = root.querySelector<HTMLElement>('.mk-island__cta');
  const backdrops = [...root.querySelectorAll<HTMLElement>('[data-mk-island-close]')];
  let active: string | null = null;
  let trigger: HTMLElement | null = null;
  let scrollStart = 0;
  let armed = false;
  let focusTimer: ReturnType<typeof setTimeout> | undefined;
  let entered = false;
  let entry: gsap.core.Tween | null = null;

  const flag = (el: Element | null, name: string, on: boolean) => {
    if (el) scope.attr(el, name, on ? '' : null);
  };
  const sync = () => {
    for (const panel of panels) {
      const on = panel.dataset.mkIslandPanel === active;
      // A closing panel stays in the collapsing grid for its exit.
      if (active) flag(panel, 'hidden', !on);
      scope.attr(panel, 'aria-hidden', String(!on));
      flag(panel, 'inert', !on);
    }
    for (const button of toggles) scope.attr(button, 'aria-expanded', String(button.dataset.mkIslandToggle === active));
    flag(cta, 'inert', Boolean(active));
    for (const backdrop of backdrops) {
      flag(backdrop, 'inert', !active);
      scope.attr(backdrop, 'aria-hidden', String(!active));
    }
    flag(root, 'data-mk-open', Boolean(active));
    scope.attr(root, 'data-mk-active', active);
  };
  const stagger = (opening: boolean) => {
    root.querySelectorAll<HTMLElement>('[data-mk-island-item]').forEach((item, index) => {
      // Saves the original style once, so destroy() puts it back.
      scope.attr(item, 'style', item.getAttribute('style'));
      item.style.setProperty('--mk-island-delay', opening ? `${Number((t.delay + index * t.step).toFixed(3))}s` : '0s');
    });
  };

  const close = (returnFocus = true) => {
    if (scope.disposed || !active) return;
    clearTimeout(focusTimer);
    active = null;
    stagger(false);
    sync();
    onChange?.(null);
    if (returnFocus && trigger?.isConnected) trigger.focus({ preventScroll: true });
  };
  const open = (name = panels[0]!.dataset.mkIslandPanel!, source?: HTMLElement) => {
    if (scope.disposed) return;
    const panel = panels.find((el) => el.dataset.mkIslandPanel === name);
    if (!panel) return;
    const wasClosed = !active;
    clearTimeout(focusTimer);
    active = name;
    trigger = source ?? toggles.find((el) => el.dataset.mkIslandToggle === name) ?? trigger;
    if (wasClosed) {
      scrollStart = window.scrollY;
      armed = false;
      stagger(true);
    }
    sync();
    onChange?.(name);
    if (focusOnOpen)
      focusTimer = setTimeout(
        () => {
          if (active !== name) return;
          const first = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].find((el) => !el.closest('[hidden], [inert]'));
          (first ?? panel).focus({ preventScroll: true });
        },
        reduced() ? 0 : t.focus,
      );
  };
  const toggle = (name = panels[0]!.dataset.mkIslandPanel!, source?: HTMLElement) => (active === name ? close(false) : open(name, source));

  for (const panel of panels) {
    if (!panel.id) scope.attr(panel, 'id', `mk-island-panel-${++sequence}`);
    if (!panel.hasAttribute('tabindex')) scope.attr(panel, 'tabindex', '-1');
    if (!panel.hasAttribute('role')) scope.attr(panel, 'role', 'region');
  }
  for (const button of toggles) {
    const panel = panels.find((el) => el.dataset.mkIslandPanel === button.dataset.mkIslandToggle);
    if (panel) scope.attr(button, 'aria-controls', panel.id);
    scope.on(button, 'click', () => toggle(button.dataset.mkIslandToggle, button));
  }
  for (const backdrop of backdrops) scope.on(backdrop, 'click', () => close(true));
  scope.on(document, 'keydown', (event) => {
    if (active && (event as KeyboardEvent).key === 'Escape') {
      event.preventDefault();
      close(true);
    }
  });
  if (closeOnNavigate)
    scope.on(root, 'click', (event) => {
      const link = (event.target as Element | null)?.closest?.('a[href]');
      if (active && link?.closest('[data-mk-island-panel]')) close(false);
    });
  if (closeOnScroll) {
    const arm = () => {
      if (active) armed = true;
    };
    scope.on(window, 'wheel', arm, { passive: true });
    scope.on(window, 'touchmove', arm, { passive: true });
    scope.on(
      window,
      'scroll',
      () => {
        if (active && armed && Math.abs(window.scrollY - scrollStart) > 1) close(false);
      },
      { passive: true },
    );
  }
  scope.add(() => clearTimeout(focusTimer));

  // iyo's entrance gives only a duration, so GSAP's default ease (power1.out) applies.
  const moving = entrance !== false && entrances();
  if (moving) gsap.set(shell, { yPercent: t.offset });
  const ready = () => {
    if (scope.disposed || entered || !moving) return;
    entered = true;
    entry = gsap.to(shell, { yPercent: 0, duration: t.entrance });
  };
  scope.add(() => {
    entry?.kill();
    if (moving) gsap.set(shell, { clearProps: 'transform,translate' });
    if (shell.getAttribute('style') === '') shell.removeAttribute('style');
  });

  sync();
  if (entrance === true) ready();
  scope.attr(root, 'data-mk-ready', '');

  return {
    open: (name?: string) => open(name),
    close,
    toggle: (name?: string) => toggle(name),
    ready,
    get active() {
      return active;
    },
    destroy: () => scope.dispose(),
  };
}
