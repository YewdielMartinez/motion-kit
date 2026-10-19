import { entrances } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { TIMING } from '../../core/timing';
import { inert, warnOnce, type Instance } from '../../core/types';

/*
 * Siena's marquee: the first child (the group) is copied until the strip is
 * full, plus one; every copy slides its own length in a linear loop, so the
 * strip never shows a seam. Speed: 2 s per item in the group (at most 14).
 * Copies are aria-hidden and inert: readers and keyboards meet the group once.
 */

export interface MarqueeOptions {
  /** 'x' (default) or 'y' (Siena's vertical strip). */
  axis?: 'x' | 'y';
  /** Seconds per item. */
  speed?: number;
  reverse?: boolean;
}

export interface MarqueeInstance extends Instance {
  /** Recount the copies (after the content or size changed). */
  refresh(): void;
}

export function createMarquee(root: HTMLElement | null, options: MarqueeOptions = {}): MarqueeInstance {
  const group = (root?.firstElementChild as HTMLElement | null) ?? null;
  if (!root || !group) {
    warnOnce('marquee: needs a group inside');
    return inert({ refresh() {} });
  }
  const t = TIMING.marquee;
  const { axis = 'x', speed = t.perItem, reverse = false } = options;
  const scope = createScope();
  const classes = ['mk-marquee', `mk-marquee--${axis}`, reverse && 'mk-marquee--reverse'].filter(Boolean).join(' ');
  scope.attr(root, 'class', [root.getAttribute('class'), classes].filter(Boolean).join(' '));
  const items = Math.min(group.children.length || 1, t.maxItems);
  root.style.setProperty('--mk-marquee-duration', `${items * speed}s`);
  scope.add(() => {
    root.style.removeProperty('--mk-marquee-duration');
    if (root.getAttribute('style') === '') root.removeAttribute('style');
  });
  let copies: HTMLElement[] = [];

  const refresh = () => {
    for (const copy of copies.splice(0)) copy.remove();
    if (!entrances()) return;
    const size = axis === 'x' ? group.offsetWidth : group.offsetHeight;
    const room = axis === 'x' ? root.clientWidth : root.clientHeight;
    // Unmeasurable (hidden, not laid out yet): five copies, like Siena.
    const count = size > 0 ? Math.max(1, Math.ceil(room / size)) + 1 : 5;
    for (let i = 0; i < count; i++) {
      const copy = group.cloneNode(true) as HTMLElement;
      copy.setAttribute('aria-hidden', 'true');
      copy.inert = true;
      for (const el of copy.querySelectorAll('[id]')) el.removeAttribute('id');
      root.append(copy);
      copies.push(copy);
    }
  };
  refresh();
  scope.add(() => {
    for (const copy of copies.splice(0)) copy.remove();
  });
  root.dataset.mkReady = '';

  return {
    refresh,
    destroy() {
      scope.dispose();
      delete root.dataset.mkReady;
    },
  };
}
