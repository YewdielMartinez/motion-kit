import { reduced } from '../core/reduced';
import { TIMING } from '../core/timing';
import { warnOnce } from '../core/types';

/*
 * Play Stepbro's utility animations (css/effects/anim.css) from code: animate()
 * restarts one even when it is already playing and resolves when it ends;
 * leave() plays an exit and then removes (or hides) the element.
 */

export const ANIMATIONS = [
  'out',
  'out-left',
  'out-bottom',
  'collapse',
  'highlight',
  'shake',
  'shake-strong',
  'fade',
  'wipe',
  'progress-in',
] as const;
export type AnimationName = (typeof ANIMATIONS)[number];
export type ExitName = 'out' | 'out-left' | 'out-bottom' | 'collapse';

const EXITS = new Set<AnimationName>(['out', 'out-left', 'out-bottom', 'collapse']);

export interface AnimateOptions {
  signal?: AbortSignal;
}

export function animate(el: Element, name: AnimationName, { signal }: AnimateOptions = {}): Promise<void> {
  const className = `mk-anim-${name}`;
  if (!ANIMATIONS.includes(name)) {
    warnOnce(`animate: unknown animation "${String(name)}" (use ${ANIMATIONS.join(', ')})`);
    return Promise.resolve();
  }
  if (reduced()) return Promise.resolve();
  const element = el as HTMLElement;
  if (name === 'collapse') element.style.setProperty('--mk-collapse-from', `${element.offsetHeight}px`);
  // Off, reflow, on: the browser starts the animation over.
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
  return new Promise((resolve) => {
    const finish = (keep: boolean) => {
      element.removeEventListener('animationend', onEnd);
      signal?.removeEventListener('abort', onAbort);
      clearTimeout(timer);
      if (!keep) element.classList.remove(className);
      resolve();
    };
    const onEnd = (event: Event) => {
      if ((event as AnimationEvent).animationName === `mk-${name}`) finish(EXITS.has(name));
    };
    const onAbort = () => finish(false);
    element.addEventListener('animationend', onEnd);
    signal?.addEventListener('abort', onAbort, { once: true });
    const timer = setTimeout(() => finish(EXITS.has(name)), TIMING.effects[name] * 1000 + 100);
    if (signal?.aborted) onAbort();
  });
}

export interface LeaveOptions {
  /** Remove the element (default) or hide it. */
  remove?: boolean;
}

export async function leave(el: Element, name: ExitName, { remove = true }: LeaveOptions = {}): Promise<void> {
  const focused = el.contains(document.activeElement) ? (document.activeElement as HTMLElement) : null;
  await animate(el, name);
  focused?.blur();
  if (remove) {
    el.remove();
    return;
  }
  (el as HTMLElement).hidden = true;
  el.classList.remove(`mk-anim-${name}`);
  (el as HTMLElement).style.removeProperty('--mk-collapse-from');
  if (el.getAttribute('style') === '') el.removeAttribute('style');
}
