import { gsap, registerMotion } from '../../core/gsap';
import { entrances } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';
import { shows, thresholds } from '../../core/visible';

/*
 * Fade content: a container whose content comes out of a blur and a fade
 * (and an optional rise) when it enters the viewport — the kit's blurIn
 * (power2.out) as a scroll entrance. Children marked [data-mk-fade-item]
 * (or every direct child with eachChild) enter one after another, each when
 * it shows, `stagger` ms apart within a batch. Only opacity, filter and
 * transform move, so nothing shifts the layout. once (default) plays a single
 * time; otherwise an item goes back to its start state when it leaves and
 * enters again. reset() puts everything back and waits for the viewport
 * again; play() shows everything now. Reduced motion, or a page whose
 * scripts failed (MK_HEAD_SCRIPT gave up), shows the content at once.
 * Before the engine starts, css hides the container only when the head
 * script is present; without JavaScript the content is simply visible.
 */

export interface FadeContentOptions {
  /** Blur at the start, px (0 = none; default 12). */
  blur?: number;
  /** ms (default 700). */
  duration?: number;
  /** ms before the first item (default 0). */
  delay?: number;
  /** Share of an item that must show, 0–1 (default 0.2). */
  threshold?: number;
  /** Opacity at the start (default 0). */
  initialOpacity?: number;
  /** px the content rises from (default 0). */
  rise?: number;
  /** ms between items entering together (default 60). */
  stagger?: number;
  /** Animate every direct child as an item when none is marked [data-mk-fade-item]. */
  eachChild?: boolean;
  /** Play once (default) or again each time it re-enters. */
  once?: boolean;
  /** GSAP ease (default 'power2.out', like blurIn; kit eases are `mk-*`). */
  ease?: string;
  /** view: when it shows (default); load: at once; manual: only play(). */
  trigger?: 'view' | 'load' | 'manual';
  /** The scroller to observe against: an element or a selector (closest ancestor first). Default: the viewport. */
  scrollRoot?: Element | string | null;
  /** IntersectionObserver rootMargin (default '0px'). */
  rootMargin?: string;
}

export interface FadeContentInstance extends Instance {
  /** Show everything now. */
  play(): void;
  /** Back to the start state; with trigger 'view' it waits for the viewport again (what shows enters again). */
  reset(): void;
  /** Every item has entered. */
  readonly shown: boolean;
}

/** Inline properties the entrance writes; destroy() and the end of each entrance put them back. */
const PROPS = ['opacity', 'filter', 'transform', 'translate', 'rotate', 'scale', 'will-change'];
const CONTAINER = '.mk-fade-content, mk-fade-content, [data-mk~="fade-content"]';

const num = (value: unknown, fallback: number, min = -Infinity, max = Infinity) => {
  const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

export function createFadeContent(root: HTMLElement | null, options: FadeContentOptions = {}): FadeContentInstance {
  if (!root) {
    warnOnce('fade-content: missing root');
    return inert<FadeContentInstance>({ play() {}, reset() {}, shown: true });
  }
  registerMotion();
  const scope = createScope();
  const blur = num(options.blur, 12, 0);
  const duration = num(options.duration, 700, 0) / 1000;
  const delay = num(options.delay, 0, 0) / 1000;
  const threshold = num(options.threshold, 0.2, 0, 1);
  const initialOpacity = num(options.initialOpacity, 0, 0, 1);
  const rise = num(options.rise, 0);
  const stagger = num(options.stagger, 60, 0) / 1000;
  const once = options.once !== false;
  const ease = options.ease || 'power2.out';
  const trigger = options.trigger === 'load' || options.trigger === 'manual' ? options.trigger : 'view';

  // Items: marked ones that belong to this container (not to a nested one), every child, or the container itself.
  const ours = (el: HTMLElement) => {
    for (let node = el.parentElement; node && node !== root; node = node.parentElement) if (node.matches(CONTAINER)) return false;
    return true;
  };
  const marked = [...root.querySelectorAll<HTMLElement>('[data-mk-fade-item]')].filter(ours);
  const targets = marked.length ? marked : options.eachChild ? ([...root.children].filter((el) => el instanceof HTMLElement) as HTMLElement[]) : [root];

  if (!entrances() || !targets.length) {
    scope.attr(root, 'data-mk-ready', '');
    return { play() {}, reset() {}, shown: true, destroy: () => scope.dispose() };
  }

  // What each item had inline, so the entrance and destroy() leave it exactly so.
  const originals = new Map<HTMLElement, { raw: string | null; css: string; values: string[] }>();
  for (const el of targets) originals.set(el, { raw: el.getAttribute('style'), css: el.style.cssText, values: PROPS.map((prop) => el.style.getPropertyValue(prop)) });
  const settle = (el: HTMLElement) => {
    const saved = originals.get(el);
    if (!saved) return;
    PROPS.forEach((prop, i) => {
      if (saved.values[i]) el.style.setProperty(prop, saved.values[i]!);
      else el.style.removeProperty(prop);
    });
    // Nothing else changed meanwhile: put the attribute back word for word.
    if (el.style.cssText === saved.css) {
      if (saved.raw === null) el.removeAttribute('style');
      else el.setAttribute('style', saved.raw);
    }
    delete (el as unknown as { _gsap?: unknown })._gsap;
  };
  scope.add(() => {
    gsap.killTweensOf(targets);
    targets.forEach(settle);
  });

  const start: gsap.TweenVars = { opacity: initialOpacity };
  const end: gsap.TweenVars = { opacity: 1 };
  if (blur > 0) {
    start.filter = `blur(${blur}px)`;
    end.filter = 'blur(0px)';
  }
  if (rise) {
    start.y = rise;
    end.y = 0;
  }

  const shown = new Set<HTMLElement>();
  const hide = (el: HTMLElement) => {
    gsap.killTweensOf(el);
    shown.delete(el);
    gsap.set(el, start);
  };
  const reveal = (els: HTMLElement[]) => {
    const fresh = targets.filter((el) => els.includes(el) && !shown.has(el));
    fresh.forEach((el, i) => {
      shown.add(el);
      gsap.killTweensOf(el);
      gsap.to(el, { ...end, duration, ease, delay: delay + i * stagger, onComplete: () => settle(el) });
    });
  };

  let observer: IntersectionObserver | null = null;
  const resolveRoot = (): Element | null => {
    const value = options.scrollRoot;
    if (!value) return null;
    if (typeof value !== 'string') return value;
    try {
      return root.parentElement?.closest(value) ?? document.querySelector(value);
    } catch {
      warnOnce(`fade-content: invalid scrollRoot "${value}"`);
      return null;
    }
  };
  const watch = () => {
    if (trigger !== 'view' || typeof IntersectionObserver !== 'function') return;
    observer?.disconnect();
    observer = new IntersectionObserver(
      (entries) => {
        const entering: HTMLElement[] = [];
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          if (shows(entry, threshold)) {
            entering.push(el);
            if (once) observer?.unobserve(el);
          } else if (!once && !entry.isIntersecting && shown.has(el)) hide(el);
        }
        if (entering.length) reveal(entering);
      },
      { root: resolveRoot(), rootMargin: options.rootMargin || '0px', threshold: thresholds(threshold) },
    );
    for (const el of targets) observer.observe(el);
  };
  scope.add(() => observer?.disconnect());

  targets.forEach(hide);
  scope.attr(root, 'data-mk-ready', '');
  if (trigger === 'load') reveal(targets);
  else watch();

  return {
    play: () => {
      if (!scope.disposed) reveal(targets);
    },
    reset() {
      if (scope.disposed) return;
      targets.forEach(hide);
      // Observing again reports what shows right now, so it enters again.
      watch();
    },
    get shown() {
      return shown.size === targets.length;
    },
    destroy: () => scope.dispose(),
  };
}
