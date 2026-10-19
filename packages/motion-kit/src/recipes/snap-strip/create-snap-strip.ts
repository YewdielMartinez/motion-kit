import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { TIMING } from '../../core/timing';
import { inert, warnOnce, type Instance } from '../../core/types';

/*
 * iyo.ai's phone cards: a native scroll-snap strip that moves on by one card
 * every 5 s while it is on screen (starting `delay` ms after it shows), waits
 * 2 s after a touch, drag or wheel before carrying on, and wraps from the last
 * card to the first. iyo drives it with Smooothy; this keeps the browser's own
 * scrolling and snapping instead of a physics slider.
 */

export interface SnapStripOptions {
  autoplay?: boolean;
  /** Milliseconds between cards (iyo: 5000). */
  interval?: number;
  /** Milliseconds to wait after the reader touches it (iyo: 2000). */
  resume?: number;
  /** Milliseconds after it shows before autoplay starts (iyo's data-delay: 500). */
  delay?: number;
}

export interface SnapStripInstance extends Instance {
  next(): void;
  previous(): void;
  /** Index of the card nearest the start edge. */
  readonly index: number;
}

export function createSnapStrip(root: HTMLElement | null, options: SnapStripOptions = {}): SnapStripInstance {
  if (!root || root.children.length < 2) {
    warnOnce('snap-strip: needs a strip with at least two cards');
    return inert({ next() {}, previous() {}, index: 0 });
  }
  const t = TIMING.snapStrip;
  const { autoplay = true, interval = t.interval, resume = t.resume, delay = t.delay } = options;
  const scope = createScope();
  const items = () => [...root.children] as HTMLElement[];
  const startScroll = root.scrollLeft;
  let timer: ReturnType<typeof setInterval> | undefined;
  let waiting: ReturnType<typeof setTimeout> | undefined;
  let visible = typeof IntersectionObserver !== 'function';
  let touching = false;

  const offsetOf = (item: HTMLElement) => item.getBoundingClientRect().left - root.getBoundingClientRect().left;
  const nearest = () => {
    let best = 0;
    items().forEach((item, i, all) => {
      if (Math.abs(offsetOf(item)) < Math.abs(offsetOf(all[best]!))) best = i;
    });
    return best;
  };
  const move = (step: number) => {
    if (scope.disposed) return;
    const all = items();
    const target = all[(nearest() + step + all.length) % all.length]!;
    root.scrollTo({ left: offsetOf(target) + root.scrollLeft, behavior: reduced() ? 'instant' : 'smooth' });
  };

  const stop = () => {
    clearInterval(timer);
    timer = undefined;
  };
  const start = () => {
    if (scope.disposed || !autoplay || reduced() || !visible || touching || document.hidden || timer) return;
    timer = setInterval(() => move(1), interval);
  };
  const later = (fn: () => void, ms: number) => {
    clearTimeout(waiting);
    waiting = setTimeout(fn, ms);
  };
  scope.add(() => {
    stop();
    clearTimeout(waiting);
  });

  const hold = () => {
    touching = true;
    stop();
  };
  const release = () => {
    if (!touching) return;
    later(() => {
      touching = false;
      start();
    }, resume);
  };
  scope.on(root, 'pointerdown', hold, { passive: true });
  scope.on(root, 'touchstart', hold, { passive: true });
  scope.on(window, 'pointerup', release, { passive: true });
  scope.on(window, 'pointercancel', release, { passive: true });
  scope.on(window, 'touchend', release, { passive: true });
  scope.on(
    root,
    'wheel',
    () => {
      hold();
      release();
    },
    { passive: true },
  );
  scope.on(document, 'visibilitychange', () => {
    stop();
    start();
  });

  if (typeof IntersectionObserver === 'function') {
    const observer = scope.observe(
      new IntersectionObserver(([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        stop();
        if (visible) later(start, delay);
        else clearTimeout(waiting);
      }),
    );
    observer.observe(root);
  } else later(start, delay);

  scope.add(() => {
    root.scrollLeft = startScroll;
  });
  scope.attr(root, 'data-mk-ready', '');

  return {
    next: () => move(1),
    previous: () => move(-1),
    get index() {
      return nearest();
    },
    destroy: () => scope.dispose(),
  };
}
