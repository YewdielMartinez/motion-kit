import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';
import { press } from '../../motion/micro';

/*
 * Orbit menu: a square button in the middle whose options come out around it
 * (four make a cross: up, right, down, left; more share the circle). Opening,
 * the button's lines turn into an ×, it goes glassy, and each option swirls out
 * of it along an arc, its distance on the swatch curve (.38,.49,0,1.5) so it
 * overshoots and settles, out of a blur, 45 ms after the one before; closing,
 * they keep turning and are drawn back in (.3 s). Arrows pick the option on
 * that side, Tab walks them, Escape or a click outside closes and gives focus
 * back. Closed options are inert. Choosing one presses it and closes.
 */

export interface OrbitMenuOptions {
  /** Distance of the options from the middle, px (default 96). */
  radius?: number;
  /** Where the first option sits, degrees clockwise from the top (default 0). */
  start?: number;
  /** Close after an option is chosen (default true). */
  closeOnSelect?: boolean;
  onToggle?: (open: boolean) => void;
  /** An option was chosen: its data-mk-value, else its position. */
  onSelect?: (value: string) => void;
}

export interface OrbitMenuInstance extends Instance {
  open(): void;
  close(): void;
  toggle(): void;
  readonly isOpen: boolean;
}

export function createOrbitMenu(root: HTMLElement | null, options: OrbitMenuOptions = {}): OrbitMenuInstance {
  const toggle = root?.querySelector<HTMLButtonElement>('[data-mk-orbit-toggle]') ?? null;
  const items = root ? [...root.querySelectorAll<HTMLElement>('[data-mk-orbit-item]')] : [];
  if (!root || !toggle || !items.length) {
    if (root) warnOnce('orbit-menu: needs a [data-mk-orbit-toggle] and at least one [data-mk-orbit-item]');
    return inert({ open() {}, close() {}, toggle() {}, isOpen: false });
  }
  registerMotion();
  const scope = createScope();
  const radius = Number.isFinite(options.radius) ? Math.max(24, options.radius!) : 96;
  const start = ((Number.isFinite(options.start) ? options.start! : 0) * Math.PI) / 180;
  const angles = items.map((_, i) => start + (i * Math.PI * 2) / items.length);
  const valueOf = (item: HTMLElement) => item.dataset.mkValue ?? String(items.indexOf(item));

  // The lines that turn into an ×, when the button brings no icon of its own.
  if (!toggle.children.length && !toggle.textContent?.trim()) {
    const burger = document.createElement('span');
    burger.dataset.mkOrbitBurger = '';
    burger.setAttribute('aria-hidden', 'true');
    burger.append(document.createElement('i'), document.createElement('i'), document.createElement('i'));
    toggle.append(burger);
    scope.add(() => burger.remove());
  }
  scope.attr(toggle, 'aria-expanded', 'false');
  scope.attr(toggle, 'aria-haspopup', 'true');
  if (!toggle.getAttribute('aria-label') && !toggle.textContent?.trim()) scope.attr(toggle, 'aria-label', 'Menú');
  for (const item of items) {
    scope.attr(item, 'inert', '');
    if (item instanceof HTMLButtonElement) scope.attr(item, 'type', item.getAttribute('type') ?? 'button');
  }
  scope.attr(root, 'data-mk-ready', '');
  scope.attr(root, 'data-mk-state', 'closed');

  const states = items.map((_, i) => ({ a: angles[i]!, r: 0 }));
  const apply = (i: number) => {
    const { a, r } = states[i]!;
    gsap.set(items[i]!, { x: r * Math.sin(a), y: -r * Math.cos(a) });
  };
  let timeline: gsap.core.Timeline | null = null;
  scope.add(() => {
    timeline?.kill();
    gsap.set(items, { clearProps: 'transform,opacity,filter,visibility' });
  });
  gsap.set(items, { opacity: 0, scale: 0.3, visibility: 'hidden' });

  let open = false;
  const set = (next: boolean, focus: 'first' | 'toggle' | false = false) => {
    if (next === open) return;
    open = next;
    toggle.setAttribute('aria-expanded', String(open));
    root.dataset.mkState = open ? 'open' : 'closed';
    for (const item of items) item.toggleAttribute('inert', !open);
    timeline?.kill();
    if (reduced()) {
      items.forEach((item, i) => {
        states[i] = { a: angles[i]!, r: open ? radius : 0 };
        apply(i);
        gsap.set(item, { opacity: open ? 1 : 0, scale: open ? 1 : 0.3, filter: 'none', visibility: open ? 'visible' : 'hidden' });
      });
    } else if (open) {
      timeline = gsap.timeline();
      items.forEach((item, i) => {
        const state = states[i]!;
        // From a little behind its place, swirling out to it.
        if (state.r < 1) state.a = angles[i]! - 0.7;
        const at = i * 0.045;
        gsap.set(item, { visibility: 'visible' });
        timeline!.to(state, { r: radius, duration: 0.55, ease: EASE.swatch, onUpdate: () => apply(i) }, at);
        timeline!.to(state, { a: angles[i]!, duration: 0.5, ease: 'power3.out', onUpdate: () => apply(i) }, at);
        timeline!.fromTo(item, { filter: 'blur(8px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.35, ease: 'power2.out', clearProps: 'filter' }, at);
      });
    } else {
      timeline = gsap.timeline();
      [...items].reverse().forEach((item, k) => {
        const i = items.length - 1 - k;
        const state = states[i]!;
        const at = k * 0.03;
        timeline!.to(state, { r: 0, a: state.a + 0.6, duration: 0.3, ease: 'power2.in', onUpdate: () => apply(i) }, at);
        timeline!.to(item, { opacity: 0, scale: 0.3, filter: 'blur(6px)', duration: 0.28, ease: 'power2.in', onComplete: () => {
          gsap.set(item, { visibility: 'hidden', clearProps: 'filter' });
        } }, at);
      });
    }
    if (focus === 'first') items[0]!.focus();
    if (focus === 'toggle') toggle.focus();
    options.onToggle?.(open);
    root.dispatchEvent(new CustomEvent('mk:toggle', { bubbles: true, detail: { open } }));
  };

  scope.on(toggle, 'click', (event) => {
    press(toggle);
    // A keyboard click (detail 0) opens onto the first option.
    set(!open, !open && (event as MouseEvent).detail === 0 ? 'first' : false);
  });
  scope.on(root, 'click', (event) => {
    const item = (event.target as Element).closest<HTMLElement>('[data-mk-orbit-item]');
    if (!item || !items.includes(item) || !open) return;
    press(item);
    const value = valueOf(item);
    options.onSelect?.(value);
    root.dispatchEvent(new CustomEvent('mk:select', { bubbles: true, detail: { value } }));
    if (options.closeOnSelect !== false) set(false, 'toggle');
  });
  // Arrows: the option on that side (the nearest angle).
  const sides: Record<string, number> = { ArrowUp: 0, ArrowRight: Math.PI / 2, ArrowDown: Math.PI, ArrowLeft: (Math.PI * 3) / 2 };
  scope.on(root, 'keydown', (event) => {
    const key = (event as KeyboardEvent).key;
    if (key === 'Escape' && open) {
      event.preventDefault();
      set(false, 'toggle');
      return;
    }
    if (!(key in sides)) return;
    if (!open) {
      if (document.activeElement !== toggle) return;
      event.preventDefault();
      set(true);
    } else event.preventDefault();
    const want = sides[key]!;
    const gap = (a: number) => {
      const d = Math.abs((((a - want) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
      return d;
    };
    let best = 0;
    angles.forEach((a, i) => {
      if (gap(a) < gap(angles[best]!)) best = i;
    });
    items[best]!.focus();
  });
  scope.on(document, 'pointerdown', (event) => {
    if (open && !root.contains(event.target as Node)) set(false);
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
