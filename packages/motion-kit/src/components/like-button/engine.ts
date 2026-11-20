import { gsap, ELASTIC, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { numberFormat } from '../../core/dates';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { burst, rollDigits } from '../../motion/micro';

/*
 * Like button: a heart and a count on a toggle button (aria-pressed). Liking it
 * squeezes the heart, fills it from the centre and springs it to 1.25 and back
 * (elastic), a ring and seven pairs of particles fly out, and the count rolls up.
 * Unliking empties the heart with a small dip and rolls the count down.
 */

export interface LikeButtonOptions {
  liked?: boolean;
  count?: number;
  /** Accessible name (default 'Me gusta'). */
  label?: string;
  /** Hide the count. */
  hideCount?: boolean;
  onChange?: (liked: boolean, count: number) => void;
}

export interface LikeButtonInstance extends Instance {
  setLiked(liked: boolean, notify?: boolean): void;
  setCount(count: number): void;
  /** New accessible name in place (a running like animation keeps going). */
  setLabel(label: string): void;
  /** Show or hide the count in place. */
  setHideCount(hide: boolean): void;
  readonly liked: boolean;
  readonly count: number;
}

const SVG = 'http://www.w3.org/2000/svg';
// The heart's centre in viewBox units (x middle, 55 % down its box): the fill grows from and shrinks into it. It
// sits in the from-vars, since an SVG child defaults to its top-left corner and the first frame is set before the to-vars.
const HEART_ORIGIN = '12 14.1';
const HEART = 'M12 20.5s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 7.5 2.8c0 5.5-7.5 10.1-7.5 10.1z';

export function createLikeButton(root: HTMLElement | null, options: LikeButtonOptions = {}): LikeButtonInstance {
  const button = root ? ((root.matches('button') ? root : root.querySelector('button')) as HTMLButtonElement | null) : null;
  if (!root || !button) return inert({ setLiked() {}, setCount() {}, setLabel() {}, setHideCount() {}, liked: false, count: 0 });
  registerMotion();
  const scope = createScope();
  let liked = Boolean(options.liked);
  let count = Math.max(0, Math.round(Number.isFinite(options.count) ? options.count! : 0));
  const format = (n: number) => numberFormat(root, { notation: n >= 10000 ? 'compact' : 'standard' }).format(n);

  const made: Element[] = [];
  scope.add(() => made.forEach((element) => element.remove()));
  const icon = document.createElementNS(SVG, 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  icon.dataset.mkLikeIcon = '';
  const outline = document.createElementNS(SVG, 'path');
  outline.setAttribute('d', HEART);
  outline.dataset.mkPart = 'outline';
  const fill = document.createElementNS(SVG, 'path');
  fill.setAttribute('d', HEART);
  fill.dataset.mkPart = 'fill';
  icon.append(outline, fill);
  // The heart's own box: the burst (ring and particles) starts from it, not from the middle of the pill.
  const heart = document.createElement('span');
  heart.dataset.mkLikeHeart = '';
  heart.append(icon);
  const name = document.createElement('span');
  name.className = 'mk-sr-only';
  name.textContent = options.label ?? 'Me gusta';
  const counter = document.createElement('span');
  counter.dataset.mkLikeCount = '';
  counter.hidden = Boolean(options.hideCount);
  button.prepend(heart);
  button.append(name, counter);
  made.push(heart, name, counter);

  scope.attr(button, 'type', button.getAttribute('type') ?? 'button');
  scope.attr(button, 'data-mk-like', '');
  scope.attr(root, 'data-mk-ready', '');

  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    // Finished ones leave as new ones arrive: the animation's own onComplete stays untouched.
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };
  scope.add(() => {
    for (const effect of effects) effect.kill();
    effects.clear();
    gsap.killTweensOf([icon, fill]);
  });

  // The resting heart is pure CSS (aria-pressed shows or hides the fill), so creating
  // a button reads no styles. Tweens own the fill only while they run and clear after.
  const paint = () => {
    scope.attr(button, 'aria-pressed', String(liked));
    counter.textContent = format(count);
  };

  const animate = (on: boolean, previous: number) => {
    keep(rollDigits(counter, format(count), count >= previous ? 1 : -1, 0.4));
    const busy = gsap.getTweensOf([icon, fill]).length > 0;
    gsap.killTweensOf([icon, fill]);
    if (reduced()) {
      // An interrupted tween leaves inline values behind: hand the heart back to CSS.
      if (busy) gsap.set([icon, fill], { clearProps: 'scale,transform,opacity' });
      return;
    }
    if (on) {
      keep(
        gsap
          .timeline()
          .to(icon, { scale: 0.7, duration: 0.12, ease: 'power2.in' })
          .fromTo(fill, { scale: 0, opacity: 1, svgOrigin: HEART_ORIGIN }, { scale: 1, opacity: 1, duration: 0.3, ease: EASE.pop, clearProps: 'transform,opacity' }, '<0.05')
          .to(icon, { scale: 1, duration: 0.9, ease: ELASTIC, clearProps: 'scale,transform' }, '<'),
      );
      keep(burst(heart, { count: 7, distance: 30, colors: ['var(--mk-like-color)', 'var(--mk-like-color-2)'] }));
    } else {
      keep(
        gsap
          .timeline()
          .fromTo(fill, { opacity: 1, svgOrigin: HEART_ORIGIN }, { opacity: 1, scale: 0, duration: 0.25, ease: 'power2.in', clearProps: 'transform,opacity' })
          .fromTo(icon, { scale: 0.85 }, { scale: 1, duration: 0.5, ease: EASE.click, clearProps: 'scale,transform' }, 0),
      );
    }
  };

  const setLiked = (next: boolean, notify = true) => {
    if (scope.disposed || next === liked) return;
    const previous = count;
    liked = next;
    count = Math.max(0, count + (next ? 1 : -1));
    scope.attr(button, 'aria-pressed', String(liked));
    animate(liked, previous);
    if (reduced()) paint();
    if (!notify) return;
    options.onChange?.(liked, count);
    root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { liked, count } }));
  };

  scope.on(button, 'click', () => setLiked(!liked));
  paint();

  return {
    setLiked,
    setCount(next) {
      if (scope.disposed || !Number.isFinite(next)) return;
      const previous = count;
      count = Math.max(0, Math.round(next));
      if (count !== previous) keep(rollDigits(counter, format(count), count >= previous ? 1 : -1, 0.4));
    },
    setLabel(next) {
      if (scope.disposed) return;
      name.textContent = next ?? 'Me gusta';
    },
    setHideCount(hide) {
      if (scope.disposed) return;
      counter.hidden = Boolean(hide);
    },
    get liked() {
      return liked;
    },
    get count() {
      return count;
    },
    destroy: () => scope.dispose(),
  };
}
