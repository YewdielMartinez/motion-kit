import { gsap, EASE, registerMotion } from '../core/gsap';
import { reduced } from '../core/reduced';
import { TIMING } from '../core/timing';

/*
 * Stepbro's PrettyDetails: a disclosure grows to its content's height while the
 * content fades in, and folds back to its summary (0.32 s, signature). A
 * `[data-mk-chevron]` inside the summary turns 180° in 0.25 s.
 */

const running = new WeakMap<HTMLDetailsElement, gsap.core.Timeline>();

export function toggleDetails(details: HTMLDetailsElement, open: boolean, { duration = TIMING.details }: { duration?: number } = {}) {
  registerMotion();
  const summary = details.querySelector<HTMLElement>(':scope > summary');
  const chevron = summary?.querySelector<HTMLElement>('[data-mk-chevron]');
  running.get(details)?.kill();
  if (!summary || reduced()) {
    details.open = open;
    if (chevron) gsap.set(chevron, { rotation: open ? 180 : 0 });
    return null;
  }
  const from = details.offsetHeight;
  const content = [...details.children].filter((child): child is HTMLElement => child !== summary && child instanceof HTMLElement);
  // Both ends measured without painting them; it stays open while it animates.
  details.style.height = '';
  details.open = false;
  const closed = details.offsetHeight;
  details.open = true;
  const to = open ? details.offsetHeight : closed;
  const timeline = gsap.timeline({
    onComplete: () => {
      if (!open) details.open = false;
      gsap.set(details, { clearProps: 'height,overflow,boxSizing' });
      gsap.set(content, { clearProps: 'opacity' });
      running.delete(details);
    },
  });
  if (from !== to) {
    timeline.fromTo(details, { height: from, overflow: 'hidden', boxSizing: 'border-box' }, { height: to, duration, ease: EASE.signature }, 0);
  }
  timeline.fromTo(content, { opacity: open ? 0 : 1 }, { opacity: open ? 1 : 0, duration, ease: EASE.signature }, 0);
  if (chevron) timeline.to(chevron, { rotation: open ? 180 : 0, duration: TIMING.chevron, ease: EASE.signature }, 0);
  running.set(details, timeline);
  return timeline;
}

/**
 * Animate every disclosure under `root` with one listener. Controls inside a
 * summary keep their clicks; `data-mk-motion="none"` opts a disclosure out.
 * Returns the function that removes the listener.
 */
export function installDetailsMotion(root: Document | HTMLElement = document): () => void {
  const onClick = (event: Event) => {
    const mouse = event as MouseEvent;
    if (mouse.defaultPrevented || mouse.button !== 0) return;
    const target = mouse.target instanceof Element ? mouse.target : null;
    const summary = target?.closest('summary');
    const details = summary?.parentElement;
    if (!summary || !(details instanceof HTMLDetailsElement)) return;
    if (details.querySelector(':scope > summary') !== summary) return;
    if (details.dataset.mkMotion === 'none') return;
    const control = target?.closest('a, button, input, select, textarea');
    if (control && control !== summary && summary.contains(control)) return;
    mouse.preventDefault();
    toggleDetails(details, !details.open);
  };
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
}
