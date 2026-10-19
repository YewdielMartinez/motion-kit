import { whileVisible } from '../../core/loop';
import { wrap } from '../../core/math';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { TIMING } from '../../core/timing';
import { inert, type Instance } from '../../core/types';

export interface InfiniteReelOptions { speed?: number; friction?: number; axis?: 'x' | 'y'; }
export interface InfiniteReelInstance extends Instance {
  moveBy(pixels: number): void;
  pause(): void;
  resume(): void;
  readonly position: number;
}

export function createInfiniteReel(root: HTMLElement | null, options: InfiniteReelOptions = {}): InfiniteReelInstance {
  const track = root?.querySelector<HTMLElement>('[data-mk-reel-track]');
  if (!root || !track) return inert({ moveBy() {}, pause() {}, resume() {}, position: 0 });
  const scope = createScope();
  const still = reduced();
  const vertical = options.axis === 'y';
  scope.attr(root, 'data-mk-axis', vertical ? 'y' : 'x');
  scope.attr(root, 'tabindex', root.getAttribute('tabindex') ?? '0');
  scope.attr(track, 'style', track.getAttribute('style'));
  const copies: HTMLElement[] = [];
  let length = 0;
  let position = 0;
  let velocity = 0;
  let paused = false;
  let focused = false;
  let drag: { point: number; id: number; moved: number } | null = null;
  let suppressClick = false;
  const coordinate = (event: PointerEvent) => vertical ? event.clientY : event.clientX;
  const draw = () => {
    if (still) {
      if (vertical) root.scrollTop = position;
      else root.scrollLeft = position;
      return;
    }
    [track, ...copies].forEach((group, index) => {
      const offset = index * length - position;
      group.style.transform = vertical ? `translateY(${offset}px)` : `translateX(${offset}px)`;
    });
  };
  const measure = () => {
    copies.splice(0).forEach((copy) => copy.remove());
    const rect = track.getBoundingClientRect();
    length = vertical ? track.scrollHeight || rect.height : track.scrollWidth || rect.width;
    if (!still && length > 0) {
      const viewport = root.getBoundingClientRect();
      const count = Math.min(30, Math.ceil((vertical ? viewport.height : viewport.width) / length) + 1);
      for (let index = 0; index < count; index++) {
        const copy = track.cloneNode(true) as HTMLElement;
        copy.removeAttribute('id');
        copy.removeAttribute('data-mk-reel-track');
        copy.removeAttribute('data-mk');
        copy.setAttribute('data-mk-reel-copy', '');
        copy.setAttribute('aria-hidden', 'true');
        copy.setAttribute('inert', '');
        copy.querySelectorAll('[id]').forEach((child) => child.removeAttribute('id'));
        copy.querySelectorAll('[data-mk]').forEach((child) => child.removeAttribute('data-mk'));
        root.append(copy);
        copies.push(copy);
      }
    }
    position = length > 0 ? wrap(position, length) : 0;
    draw();
  };
  const moveBy = (pixels: number) => {
    if (scope.disposed || !Number.isFinite(pixels) || length <= 0) return;
    position = wrap(position + pixels, length);
    draw();
  };
  scope.on(root, 'wheel', (event) => {
    if (still || !length) return;
    event.preventDefault();
    const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? (vertical ? root.clientHeight : root.clientWidth) : 1;
    velocity += (vertical ? event.deltaY : event.deltaX || event.deltaY) * units * TIMING.infiniteReel.wheel;
  }, { passive: false });
  scope.on(root, 'pointerdown', (event) => {
    if (event.button !== 0 || drag || still) return;
    velocity = 0;
    suppressClick = false;
    drag = { point: coordinate(event), id: event.pointerId, moved: 0 };
  });
  scope.on(window, 'pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const delta = drag.point - coordinate(event);
    drag.moved += Math.abs(delta);
    drag.point = coordinate(event);
    if (drag.moved > TIMING.infiniteReel.dragThreshold) {
      suppressClick = true;
      root.setPointerCapture?.(event.pointerId);
      moveBy(delta);
      velocity = delta;
    }
  });
  const release = (event: PointerEvent) => {
    if (!drag || drag.id !== event.pointerId) return;
    drag = null;
    if (root.hasPointerCapture?.(event.pointerId)) root.releasePointerCapture(event.pointerId);
  };
  scope.on(window, 'pointerup', release);
  scope.on(window, 'pointercancel', (event) => { velocity = 0; release(event); });
  scope.on(root, 'lostpointercapture', release);
  scope.on(root, 'click', (event) => {
    if (suppressClick) { event.preventDefault(); event.stopPropagation(); suppressClick = false; }
  }, true);
  scope.on(root, 'focusin', () => { focused = true; });
  scope.on(root, 'focusout', (event) => { focused = root.contains(event.relatedTarget as Node | null); });
  scope.on(root, 'keydown', (event) => {
    if (event.target !== root) return;
    const next = vertical ? 'ArrowDown' : 'ArrowRight';
    const previous = vertical ? 'ArrowUp' : 'ArrowLeft';
    if (![next, previous, ' '].includes(event.key)) return;
    event.preventDefault();
    moveBy((event.key === previous ? -1 : 1) * length / Math.max(1, track.children.length));
  });
  if (typeof ResizeObserver === 'function') {
    const observer = scope.observe(new ResizeObserver(measure));
    observer.observe(root);
    observer.observe(track);
  }
  scope.on(window, 'resize', measure);
  scope.on(track, 'load', measure, true);
  const scroll = { left: root.scrollLeft, top: root.scrollTop };
  scope.add(() => {
    copies.forEach((copy) => copy.remove());
    if (drag && root.hasPointerCapture?.(drag.id)) root.releasePointerCapture(drag.id);
    root.scrollLeft = scroll.left;
    root.scrollTop = scroll.top;
  });
  measure();
  if (!still) scope.add(whileVisible(root, (dt) => {
    if (paused || focused || drag || document.hidden) return;
    moveBy(((options.speed ?? 0) + velocity) * dt);
    velocity *= Math.pow(Math.max(0, Math.min(0.999, options.friction ?? TIMING.infiniteReel.friction)), dt);
  }));
  return { moveBy, pause() { paused = true; }, resume() { paused = false; }, get position() { return position; }, destroy: () => scope.dispose() };
}
