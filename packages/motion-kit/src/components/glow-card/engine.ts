import { registerMotion } from '../../core/gsap';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';

/*
 * GlowCard: a radial light that follows the pointer over a card — a soft glow
 * in the fill and a brighter one on the border (a ring masked to the edge).
 * Created on a container of cards (group mode), the pointer anywhere near the
 * group lights the borders of the cards around it by proximity, like a grid
 * of lit edges. The engine only writes custom properties per card, once per
 * animation frame (all rects read first, then all writes): --mk-glow-x/-y
 * (pointer in the card, px), --mk-glow-on (fill, 0/1) and --mk-glow-edge
 * (border, 0–1). The CSS fades those in and out (interruptible transitions,
 * none under reduced motion). Touch: the glow follows the finger while it is
 * down. Keyboard focus lights the border fully and centres the fill.
 */

export interface GlowCardOptions {
  /** Glow colour (--mk-glow-color). Default: the theme ink (light in dark themes, a tinted dark in light ones). */
  glowColor?: string;
  /** Radius of the light in px (--mk-glow-size, 320). */
  size?: number;
  /** 0–1, scales both glows (--mk-glow-intensity, 1). */
  intensity?: number;
  /** Width of the lit border in px (--mk-glow-border-width, 1.5). */
  borderWidth?: number;
  /** Card corner radius in px (--mk-glow-radius, 24). */
  radius?: number;
  /** How far from a card (px) its border starts to light (160). */
  proximity?: number;
  /** The soft glow inside the card (default true); false keeps only the border. */
  fill?: boolean;
  /** Cards inside a group (default '.mk-glow-card, [data-mk-glow-card]'). */
  selector?: string;
}

export interface GlowCardInstance extends Instance {
  /** Pick up cards added to or removed from the group. */
  refresh(): void;
  readonly cards: HTMLElement[];
}

const CARDS = '.mk-glow-card, [data-mk-glow-card]';

interface Lit {
  x: string;
  y: string;
  on: string;
  edge: string;
}

export function createGlowCard(root: HTMLElement | null, options: GlowCardOptions = {}): GlowCardInstance {
  if (!root) {
    warnOnce('glow-card: missing root');
    return inert({ refresh() {}, cards: [] });
  }
  registerMotion();
  const scope = createScope();
  const selector = options.selector ?? CARDS;
  const proximity = typeof options.proximity === 'number' && Number.isFinite(options.proximity) ? Math.max(0, options.proximity) : 160;

  /** Put back only the inline properties the engine writes (React may own the rest of the style). */
  const keepStyle = (el: HTMLElement, props: string[]) => {
    const attribute = el.getAttribute('style');
    const css = el.style.cssText;
    const saved = props.map((prop) => [prop, el.style.getPropertyValue(prop), el.style.getPropertyPriority(prop)] as const);
    return () => {
      for (const [prop, value, priority] of saved) {
        if (value) el.style.setProperty(prop, value, priority);
        else el.style.removeProperty(prop);
      }
      // Nobody else changed it: the attribute goes back byte for byte.
      if (el.style.cssText !== css) return;
      if (attribute === null) el.removeAttribute('style');
      else el.setAttribute('style', attribute);
    };
  };

  // Options become custom properties on the root; cards inherit them (group mode) or carry them (single card).
  const vars: Array<[string, string | undefined]> = [
    ['--mk-glow-color', options.glowColor],
    ['--mk-glow-size', Number.isFinite(options.size) ? `${options.size}px` : undefined],
    ['--mk-glow-intensity', Number.isFinite(options.intensity) ? String(Math.max(0, Math.min(1, options.intensity!))) : undefined],
    ['--mk-glow-border-width', Number.isFinite(options.borderWidth) ? `${options.borderWidth}px` : undefined],
    ['--mk-glow-radius', Number.isFinite(options.radius) ? `${options.radius}px` : undefined],
    ['--mk-glow-fill', options.fill === false ? '0' : undefined],
  ];
  const used = vars.filter(([, value]) => value !== undefined);
  if (used.length) {
    scope.add(keepStyle(root, used.map(([name]) => name)));
    for (const [name, value] of used) root.style.setProperty(name, value!);
  }

  // ── Cards ───────────────────────────────────────────────────────────────────
  let cards: HTMLElement[] = [];
  let group = false;
  const undo = new Map<HTMLElement, () => void>();
  const lit = new Map<HTMLElement, Lit>();
  const attach = (card: HTMLElement) => {
    const restore = keepStyle(card, ['--mk-glow-x', '--mk-glow-y', '--mk-glow-on', '--mk-glow-edge', 'position', 'isolation']);
    const had = card.hasAttribute('data-mk-glow');
    card.setAttribute('data-mk-glow', '');
    // The light layers need a positioned, isolated card (above its background, under its content).
    const computed = getComputedStyle(card);
    if (computed.position === 'static') card.style.position = 'relative';
    if (computed.isolation !== 'isolate') card.style.isolation = 'isolate';
    undo.set(card, () => {
      restore();
      if (!had) card.removeAttribute('data-mk-glow');
    });
    lit.set(card, { x: '', y: '', on: '', edge: '' });
  };
  const detach = (card: HTMLElement) => {
    undo.get(card)?.();
    undo.delete(card);
    lit.delete(card);
  };
  const collect = () => {
    const nested = [...root.querySelectorAll<HTMLElement>(selector)];
    group = nested.length > 0;
    const next = group ? nested : [root];
    for (const card of cards) if (!next.includes(card)) detach(card);
    for (const card of next) if (!undo.has(card)) attach(card);
    cards = next;
    scope.attr(root, 'data-mk-glow-group', group ? '' : null);
  };
  scope.add(() => {
    for (const card of [...undo.keys()]) detach(card);
    cards = [];
  });
  collect();

  // ── Pointer → one frame of reads, then writes ──────────────────────────────
  let px = 0;
  let py = 0;
  let active = false;
  let touching = false;
  let frame = 0;
  const write = (card: HTMLElement, next: Partial<Lit>) => {
    const was = lit.get(card);
    if (!was) return;
    for (const key of ['x', 'y', 'on', 'edge'] as const) {
      const value = next[key];
      if (value === undefined || value === was[key]) continue;
      was[key] = value;
      card.style.setProperty(`--mk-glow-${key}`, value);
    }
  };
  const dark = () => {
    for (const card of cards) if (lit.get(card)?.on === '1' || Number(lit.get(card)?.edge) > 0) write(card, { on: '0', edge: '0' });
  };
  const render = () => {
    frame = 0;
    if (scope.disposed) return;
    if (!active) return dark();
    // A cheap test first: is the pointer anywhere near the group?
    const box = root.getBoundingClientRect();
    if (px < box.left - proximity || px > box.right + proximity || py < box.top - proximity || py > box.bottom + proximity) return dark();
    const rects = cards.map((card) => card.getBoundingClientRect());
    cards.forEach((card, i) => {
      const rect = rects[i]!;
      if (!rect.width && !rect.height) return;
      const dx = Math.max(rect.left - px, 0, px - rect.right);
      const dy = Math.max(rect.top - py, 0, py - rect.bottom);
      const distance = Math.hypot(dx, dy);
      const inside = distance === 0;
      const edge = inside ? 1 : proximity ? Math.max(0, 1 - distance / proximity) : 0;
      if (!inside && edge === 0) return write(card, { on: '0', edge: '0' });
      // Ease the proximity in: borders brighten quickly as the pointer arrives.
      write(card, { x: `${(px - rect.left).toFixed(1)}px`, y: `${(py - rect.top).toFixed(1)}px`, on: inside ? '1' : '0', edge: (edge * edge * (3 - 2 * edge)).toFixed(3) });
    });
  };
  const schedule = () => {
    if (!frame && !scope.disposed) frame = requestAnimationFrame(render);
  };
  scope.add(() => cancelAnimationFrame(frame));

  const doc = root.ownerDocument;
  const view = doc.defaultView ?? window;
  scope.on(doc, 'pointermove', (event) => {
    const e = event as PointerEvent;
    if (e.pointerType === 'touch' && !touching) return;
    px = e.clientX;
    py = e.clientY;
    active = true;
    schedule();
  }, { passive: true });
  scope.on(root, 'pointerdown', (event) => {
    const e = event as PointerEvent;
    if (e.pointerType !== 'touch') return;
    touching = true;
    px = e.clientX;
    py = e.clientY;
    active = true;
    schedule();
  });
  const lift = (event: Event) => {
    if ((event as PointerEvent).pointerType !== 'touch' || !touching) return;
    touching = false;
    active = false;
    schedule();
  };
  scope.on(doc, 'pointerup', lift);
  scope.on(doc, 'pointercancel', lift);
  // The pointer left the window.
  scope.on(doc, 'pointerout', (event) => {
    if ((event as PointerEvent).relatedTarget) return;
    active = false;
    schedule();
  });
  scope.on(view, 'blur', () => {
    active = false;
    schedule();
  });
  // Cards move under a still pointer when the page scrolls.
  scope.on(view, 'scroll', () => {
    if (active) schedule();
  }, { passive: true, capture: true });

  // Keyboard: the focused card's fill sits in its centre (the border lights fully in CSS).
  scope.on(root, 'focusin', (event) => {
    const card = (event.target as Element | null)?.closest<HTMLElement>(group ? selector : '*');
    const target = group ? card : root;
    if (!target || !lit.has(target)) return;
    let visible = true;
    try {
      visible = target.matches(':focus-visible') || (event.target as Element).matches(':focus-visible');
    } catch {
      // Older engines: treat every focus as visible.
    }
    if (!visible) return;
    write(target, { x: `${(target.offsetWidth / 2).toFixed(1)}px`, y: `${(target.offsetHeight / 2).toFixed(1)}px` });
  });

  // React lists and templates add or remove cards.
  if (typeof MutationObserver === 'function') {
    scope.observe(
      new MutationObserver(() => {
        if (!scope.disposed) collect();
      }),
    ).observe(root, { childList: true, subtree: true });
  }

  scope.attr(root, 'data-mk-ready', '');

  return {
    refresh: () => {
      collect();
      schedule();
    },
    get cards() {
      return [...cards];
    },
    destroy: () => scope.dispose(),
  };
}
