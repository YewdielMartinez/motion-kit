import { clamp } from '../../core/math';
import { createScope } from '../../core/scope';
import { TIMING } from '../../core/timing';
import { inert, type Instance } from '../../core/types';

export interface DragRulerOptions {
  min?: number;
  max?: number;
  step?: number;
  value?: number;
  pixelsPerUnit?: number;
  onChange?: (value: number) => void;
}

export interface DragRulerInstance extends Instance {
  set(value: number): void;
  readonly value: number;
}

export function createDragRuler(root: HTMLElement | null, options: DragRulerOptions = {}): DragRulerInstance {
  if (!root) return inert({ set() {}, value: 0 });
  const scope = createScope();
  const defaults = TIMING.dragRuler;
  const min = Number.isFinite(options.min) ? options.min! : defaults.min;
  const max = Math.max(min, Number.isFinite(options.max) ? options.max! : defaults.max);
  const step = Number.isFinite(options.step) && options.step! > 0 ? options.step! : defaults.step;
  const pixels = Number.isFinite(options.pixelsPerUnit) && options.pixelsPerUnit! > 0 ? options.pixelsPerUnit! : defaults.pixelsPerUnit;
  let value = min;
  let drag: { x: number; value: number; id: number } | null = null;
  const track = document.createElement('span');
  track.className = 'mk-drag-ruler__track';
  track.setAttribute('aria-hidden', 'true');
  const count = Math.min(500, Math.ceil((max - min) / step));
  for (let index = 0; index <= count; index++) {
    const tick = document.createElement('span');
    const tickValue = min + index * ((max - min) / Math.max(1, count));
    tick.className = 'mk-drag-ruler__tick';
    tick.style.left = `${(tickValue - min) * pixels}px`;
    if (index % 10 === 0) tick.textContent = String(Number(tickValue.toFixed(2)));
    track.append(tick);
  }
  root.append(track);
  scope.add(() => track.remove());
  scope.attr(root, 'role', 'slider');
  scope.attr(root, 'tabindex', root.getAttribute('tabindex') ?? '0');
  scope.attr(root, 'aria-orientation', 'horizontal');
  scope.attr(root, 'aria-valuemin', String(min));
  scope.attr(root, 'aria-valuemax', String(max));
  const set = (next: number, notify = true) => {
    if (scope.disposed || !Number.isFinite(next)) return;
    const snapped = clamp(Number((min + Math.round((next - min) / step) * step).toFixed(8)), min, max);
    const changed = snapped !== value;
    value = snapped;
    scope.attr(root, 'aria-valuenow', String(value));
    track.style.transform = `translateX(${-(value - min) * pixels - 3}px)`;
    if (changed && notify) {
      options.onChange?.(value);
      root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { value } }));
    }
  };
  scope.on(root, 'keydown', (event) => {
    const keys: Record<string, number> = {
      ArrowLeft: value - step, ArrowDown: value - step, ArrowRight: value + step, ArrowUp: value + step,
      PageDown: value - step * 10, PageUp: value + step * 10, Home: min, End: max,
    };
    if (!(event.key in keys)) return;
    event.preventDefault();
    set(keys[event.key]!);
  });
  scope.on(root, 'pointerdown', (event) => {
    if (event.button !== 0 || drag) return;
    drag = { x: event.clientX, value, id: event.pointerId };
    root.setPointerCapture?.(event.pointerId);
    scope.attr(root, 'data-mk-dragging', '');
    root.focus({ preventScroll: true });
  });
  scope.on(window, 'pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    set(drag.value - (event.clientX - drag.x) / pixels);
  });
  const release = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return;
    if (root.hasPointerCapture?.(drag.id)) root.releasePointerCapture(drag.id);
    drag = null;
    scope.attr(root, 'data-mk-dragging', null);
  };
  scope.on(window, 'pointerup', release);
  scope.on(window, 'pointercancel', release);
  scope.on(root, 'lostpointercapture', release);
  scope.add(() => {
    if (drag && root.hasPointerCapture?.(drag.id)) root.releasePointerCapture(drag.id);
  });
  set(options.value ?? max, false);
  return { set, get value() { return value; }, destroy: () => scope.dispose() };
}
