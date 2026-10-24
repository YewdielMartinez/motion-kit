import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';

export interface ImageZoomOptions { duration?: number; frameScale?: number; imageScale?: number; }
export interface ImageZoomInstance extends Instance { open(active: boolean): void; readonly active: boolean; }

/** Counter-zoom: the clipped frame grows as the picture inside settles to 1×. */
export function createImageZoom(root: HTMLElement | null, options: ImageZoomOptions = {}): ImageZoomInstance {
  if (!root) return inert({ open() {}, active: false });
  const scope = createScope();
  let active = false;
  let pointer = false;
  scope.attr(root, 'style', root.getAttribute('style'));
  scope.attr(root, 'data-mk-ready', '');
  const setVariable = (name: string, value: number | undefined, suffix = '') => {
    if (Number.isFinite(value)) root.style.setProperty(name, `${Math.max(0, value!)}${suffix}`);
  };
  setVariable('--mk-zoom-duration', options.duration, 's');
  setVariable('--mk-zoom-frame-scale', options.frameScale);
  setVariable('--mk-zoom-image-scale', options.imageScale);
  const set = (on: boolean) => { if (!scope.disposed) { active = on; scope.attr(root, 'data-mk-active', on ? '' : null); } };
  scope.on(root, 'pointerenter', () => { pointer = true; set(true); });
  scope.on(root, 'pointerleave', () => { pointer = false; if (!root.contains(document.activeElement)) set(false); });
  scope.on(root, 'focusin', () => set(true));
  scope.on(root, 'focusout', (event) => { if (!pointer && !root.contains((event as FocusEvent).relatedTarget as Node | null)) set(false); });
  return { open: set, get active() { return active; }, destroy: () => scope.dispose() };
}
