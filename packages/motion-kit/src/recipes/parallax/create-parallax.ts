import { registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { trackScroll, type ScrollTrack } from '../../core/scroll-track';
import { TIMING } from '../../core/timing';
import { inert, warnOnce, type Instance } from '../../core/types';

/*
 * Siena's photo parallax: the frame clips, the picture inside is scaled up
 * (1.2, or 1.3 for a stronger amount on wide screens) and travels from −10 % to
 * +10 % of its height × amount while the frame crosses the screen (a frame at
 * the top of the page counts from "top top", so it starts at −10 %). Target:
 * [data-mk-parallax-target], else the first img / video / picture, else the
 * first child.
 */

export interface ParallaxOptions {
  amount?: number;
  lerp?: number;
  /** Follow the scroll (default). Off: only seek() moves it. */
  scroll?: boolean;
}

export interface ParallaxInstance extends Instance {
  /** Show the state at progress 0…1. */
  seek(progress: number): void;
}

export function createParallax(root: HTMLElement | null, options: ParallaxOptions = {}): ParallaxInstance {
  const target =
    root?.querySelector<HTMLElement>('[data-mk-parallax-target]') ??
    root?.querySelector<HTMLElement>(':scope > img, :scope > video, :scope > picture') ??
    (root?.firstElementChild as HTMLElement | null) ??
    null;
  if (!root || !target) {
    warnOnce('parallax: needs an element with a picture inside');
    return inert({ seek() {} });
  }
  const t = TIMING.parallax;
  const { amount = 1, lerp = t.lerp, scroll = true } = options;
  const phone = typeof matchMedia === 'function' && matchMedia('(max-width: 767px)').matches;
  const scale = amount !== 1 && !phone ? t.strongScale : t.scale;
  registerMotion();
  // Not an entrance: it hides nothing, so only reduced motion stills it.
  const moving = !reduced();
  const originalTransform = target.style.transform;
  const originalOverflow = root.style.overflow;
  root.style.overflow = 'clip';

  const render = (progress: number) => {
    const p = moving ? progress : 0.5;
    const y = Number((-t.travel * amount + p * 2 * t.travel * amount).toFixed(3));
    target.style.transform = `translateY(${y}%) scale(${scale})`;
  };
  let track: ScrollTrack | null = null;
  if (moving && scroll) {
    const top = root.getBoundingClientRect().top + (window.scrollY || 0);
    track = trackScroll(root, { start: top < 20 ? 'top top' : 'top bottom', lerp, onUpdate: render });
  } else render(0.5);
  root.dataset.mkReady = '';

  return {
    seek(progress: number) {
      if (track) track.set(progress);
      else render(progress);
    },
    destroy() {
      track?.destroy();
      target.style.transform = originalTransform;
      root.style.overflow = originalOverflow;
      for (const el of [target, root]) if (el.getAttribute('style') === '') el.removeAttribute('style');
      delete root.dataset.mkReady;
    },
  };
}
