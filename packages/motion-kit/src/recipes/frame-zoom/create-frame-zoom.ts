import { gsap, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { trackScroll, type ScrollTrack } from '../../core/scroll-track';
import { TIMING } from '../../core/timing';
import { inert, warnOnce, type Instance } from '../../core/types';

/*
 * Siena's video mask: the frame and the picture inside scale in opposite
 * directions. With e = (1 − progress)·(1 − open) + open, the frame is
 * (80 + 20e) % and the picture (130 − 20e) % (phones: 95 + 5e and 105 − 5e):
 * full as it enters at the bottom, it closes like a window while it crosses the
 * screen (Siena's tracker: top bottom → bottom top). open(true) brings it back
 * to full (1 s expo.out).
 */

export interface FrameZoomOptions {
  start?: string;
  end?: string;
  lerp?: number;
  scroll?: boolean;
}

export interface FrameZoomInstance extends Instance {
  seek(progress: number): void;
  /** Full frame (true) or back to the scroll (false). */
  open(on: boolean): void;
  readonly state: { progress: number; open: number };
}

export function createFrameZoom(root: HTMLElement | null, options: FrameZoomOptions = {}): FrameZoomInstance {
  const inner = (root?.firstElementChild as HTMLElement | null) ?? null;
  if (!root || !inner) {
    warnOnce('frame-zoom: needs a frame with a picture inside');
    return inert({ seek() {}, open() {}, state: { progress: 0, open: 0 } });
  }
  const t = TIMING.frameZoom;
  const { start = 'top bottom', end = 'bottom top', lerp = t.lerp, scroll = true } = options;
  registerMotion();
  const phone = typeof matchMedia === 'function' && matchMedia('(max-width: 767px)').matches;
  const [outerBase, outerRange] = phone ? t.phoneOuter : t.outer;
  const [innerBase, innerRange] = phone ? t.phoneInner : t.inner;
  // Not an entrance: it hides nothing, so only reduced motion stills it.
  const moving = !reduced();
  const state = { progress: 0, open: 0 };
  const originals = [root.style.transform, inner.style.transform, root.style.overflow];
  root.style.overflow = 'clip';

  const render = () => {
    const e = moving ? (1 - state.progress) * (1 - state.open) + state.open : 1;
    root.style.transform = `scale(${Number(((outerBase + outerRange * e) / 100).toFixed(4))})`;
    inner.style.transform = `scale(${Number(((innerBase - innerRange * e) / 100).toFixed(4))})`;
  };
  let track: ScrollTrack | null = null;
  if (moving && scroll)
    track = trackScroll(root, {
      start,
      end,
      lerp,
      onUpdate: (value) => {
        state.progress = value;
        render();
      },
    });
  else render();
  root.dataset.mkReady = '';

  return {
    state,
    seek(progress: number) {
      if (track) track.set(progress);
      else {
        state.progress = Math.min(1, Math.max(0, progress));
        render();
      }
    },
    open(on: boolean) {
      gsap.killTweensOf(state);
      if (!moving) return;
      gsap.to(state, { open: on ? 1 : 0, duration: t.open, ease: 'expo.out', onUpdate: render });
    },
    destroy() {
      track?.destroy();
      gsap.killTweensOf(state);
      root.style.transform = originals[0]!;
      inner.style.transform = originals[1]!;
      root.style.overflow = originals[2]!;
      for (const el of [root, inner]) if (el.getAttribute('style') === '') el.removeAttribute('style');
      delete root.dataset.mkReady;
    },
  };
}
