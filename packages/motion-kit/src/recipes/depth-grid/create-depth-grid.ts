import { gsap, registerMotion } from '../../core/gsap';
import { entrances } from '../../core/reduced';
import { trackScroll, type ScrollTrack } from '../../core/scroll-track';
import { clearStyles } from '../../core/styles';
import { TIMING } from '../../core/timing';
import { inert, warnOnce, type Instance } from '../../core/types';

/*
 * Siena's About grid: the pictures come from far away — pushed out from the
 * grid's centre (900 px), deep into the screen (up to −3000 px), tilted (up to
 * 160°), nearly transparent (.05) and small (.4) — and gather into their places
 * as the grid scrolls from its top at the screen's centre to its bottom at the
 * screen's bottom (eased .1 a frame). Centre first, 0.15 s spread to the edges.
 * Siena seeks the timeline in seconds (edges stop at 85 %); this uses its
 * progress, so the grid ends fully assembled.
 */

export interface DepthGridOptions {
  start?: string;
  end?: string;
  lerp?: number;
  /** Follow the scroll (default). Off: only seek() moves it. */
  scroll?: boolean;
}

export interface DepthGridInstance extends Instance {
  seek(progress: number): void;
}

const STYLES = ['transform', 'translate', 'rotate', 'scale', 'opacity', 'visibility'];

/** Siena's Un(): where a child starts, from its centre relative to the grid's. */
function origin(child: Element, box: DOMRect) {
  const t = TIMING.depthGrid;
  const own = child.getBoundingClientRect();
  const centre = { x: box.width / 2, y: box.height / 2 };
  const point = { x: own.left - box.left + own.width / 2, y: own.top - box.top + own.height / 2 };
  const angle = Math.atan2(Math.abs(centre.y - point.y), Math.abs(centre.x - point.x));
  const cos = Math.abs(Math.cos(angle));
  const sin = Math.abs(Math.sin(angle));
  const reach = Math.hypot(centre.x, centre.y) || 1;
  const h = Math.hypot(centre.x - point.x, centre.y - point.y) / reach;
  const left = point.x < centre.x;
  const above = point.y < centre.y;
  return {
    x: (left ? -1 : 1) * cos * t.distance,
    y: (above ? -1 : 1) * sin * t.distance,
    z: t.depth * h,
    rotateX: (above ? -1 : 1) * sin * t.rotate * h,
    rotateY: (left ? 1 : -1) * cos * t.rotate * h,
  };
}

export function createDepthGrid(root: HTMLElement | null, options: DepthGridOptions = {}): DepthGridInstance {
  const items = root ? ([...root.children] as HTMLElement[]) : [];
  if (!root || !items.length) {
    warnOnce('depth-grid: needs a grid with children');
    return inert({ seek() {} });
  }
  const t = TIMING.depthGrid;
  const { start = 'top center', end = 'bottom bottom', lerp = t.lerp, scroll = true } = options;
  if (!entrances()) {
    root.dataset.mkReady = '';
    return {
      seek() {},
      destroy() {
        delete root.dataset.mkReady;
      },
    };
  }
  registerMotion();
  const perspective = root.style.perspective;
  root.style.perspective = `${t.perspective}px`;
  const box = root.getBoundingClientRect();
  const starts = items.map((item) => origin(item, box));
  const timeline = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  timeline.fromTo(
    items,
    {
      x: (i: number) => starts[i]!.x,
      y: (i: number) => starts[i]!.y,
      z: (i: number) => starts[i]!.z,
      rotateX: (i: number) => starts[i]!.rotateX,
      rotateY: (i: number) => starts[i]!.rotateY,
      autoAlpha: t.opacity,
      scale: t.scale,
    },
    {
      x: 0,
      y: 0,
      z: 0,
      rotateX: 0,
      rotateY: 0,
      autoAlpha: 1,
      scale: 1,
      duration: 1,
      stagger: { amount: t.stagger, from: 'center', grid: 'auto' },
    },
  );
  const render = (progress: number) => timeline.progress(progress);
  let track: ScrollTrack | null = null;
  if (scroll) track = trackScroll(root, { start, end, lerp, onUpdate: render });
  else render(0);
  root.dataset.mkReady = '';

  return {
    seek(progress: number) {
      if (track) track.set(progress);
      else render(progress);
    },
    destroy() {
      track?.destroy();
      timeline.kill();
      clearStyles(items, STYLES);
      root.style.perspective = perspective;
      if (root.getAttribute('style') === '') root.removeAttribute('style');
      delete root.dataset.mkReady;
    },
  };
}
