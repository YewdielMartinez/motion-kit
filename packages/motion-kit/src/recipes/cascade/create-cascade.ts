import { gsap, registerMotion } from '../../core/gsap';
import { entrances } from '../../core/reduced';
import { clearStyles } from '../../core/styles';
import { TIMING } from '../../core/timing';
import { inert, warnOnce, type Instance } from '../../core/types';
import { shows, thresholds } from '../../core/visible';

/*
 * Siena's reveal group: when the block shows (30 %), its marked children enter
 * one after another, 30 ms apart, 1.2 s expo.out — rules grow from alternating
 * sides (scaleX 0 → 1), fades appear (OFFFICE's alpha), rises come up from 200 %
 * inside their clip. When it leaves, every child goes back to its start state
 * so the block enters again next time (unless once).
 * Children: [data-mk-cascade="rule|fade|rise"].
 */

export interface CascadeOptions {
  /** Seconds before the first child (also data-mk-delay). */
  delay?: number;
  duration?: number;
  /** Seconds between children. */
  step?: number;
  once?: boolean;
  trigger?: 'scroll' | 'load' | 'manual';
}

export interface CascadeInstance extends Instance {
  play(): void;
  /** Every child back to its start state (what Siena does when the block leaves). */
  reset(): void;
}

type Kind = 'rule' | 'fade' | 'rise';
const STYLES = ['transform', 'translate', 'rotate', 'scale', 'transform-origin', 'opacity', 'visibility'];

export function createCascade(root: HTMLElement | null, options: CascadeOptions = {}): CascadeInstance {
  if (!root) {
    warnOnce('cascade: missing element');
    return inert({ play() {}, reset() {} });
  }
  const t = TIMING.cascade;
  const { duration = t.duration, step = t.step, once = false, trigger = 'scroll' } = options;
  const delay = options.delay ?? (Number(root.dataset.mkDelay) || 0);
  const items = [...root.querySelectorAll<HTMLElement>('[data-mk-cascade]')].map((el, index) => ({
    el,
    index,
    kind: (el.dataset.mkCascade as Kind) || 'fade',
  }));
  if (!entrances() || !items.length) {
    root.dataset.mkReady = '';
    return {
      play() {},
      reset() {},
      destroy() {
        delete root.dataset.mkReady;
      },
    };
  }
  registerMotion();
  let observer: IntersectionObserver | null = null;

  const setOut = ({ el, index, kind }: (typeof items)[number]) => {
    gsap.killTweensOf(el);
    if (kind === 'rule') gsap.set(el, { scaleX: 0, transformOrigin: index % 2 === 0 ? 'left center' : 'right center' });
    else if (kind === 'rise') gsap.set(el, { yPercent: t.rise });
    else gsap.set(el, { autoAlpha: 0 });
  };
  items.forEach(setOut);

  let shown = false;
  const play = () => {
    shown = true;
    for (const { el, index, kind } of items) {
      const to = kind === 'rule' ? { scaleX: 1 } : kind === 'rise' ? { yPercent: 0 } : { autoAlpha: 1 };
      gsap.to(el, { ...to, duration, ease: 'expo.out', delay: delay + index * step, overwrite: 'auto' });
    }
  };
  const reset = () => {
    shown = false;
    items.forEach(setOut);
  };

  if (trigger === 'load') play();
  else if (trigger === 'scroll' && typeof IntersectionObserver === 'function') {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (shows(entry, t.threshold)) {
            if (!shown) play();
            if (once) observer?.disconnect();
          } else if (!entry.isIntersecting && shown && !once) reset();
        }
      },
      { threshold: thresholds(t.threshold) },
    );
    observer.observe(root);
  }
  root.dataset.mkReady = '';

  return {
    play,
    reset,
    destroy() {
      observer?.disconnect();
      const elements = items.map((item) => item.el);
      gsap.killTweensOf(elements);
      clearStyles(elements, STYLES);
      delete root.dataset.mkReady;
    },
  };
}
