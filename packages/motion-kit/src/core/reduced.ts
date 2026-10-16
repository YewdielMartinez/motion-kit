/** `prefers-reduced-motion: reduce`. Always false during SSR. */
export function reduced(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Entrance animations run only with motion allowed and when the head safety net
 * (see MK_HEAD_SCRIPT) has not given up on JavaScript.
 */
export function entrances(): boolean {
  if (reduced()) return false;
  return !(typeof document !== 'undefined' && document.documentElement.classList.contains('mk-failed'));
}

/**
 * Inline this in <head> (before CSS paints). It enables the hidden entrance states
 * (`.mk-js`) and reveals everything again (`.mk-failed`) if no recipe has started
 * within 2.5 s — e.g. the bundle failed to load.
 */
export const MK_HEAD_SCRIPT =
  "(function(){var r=document.documentElement;r.classList.add('mk-js');setTimeout(function(){if(!r.classList.contains('mk-ready'))r.classList.add('mk-failed')},2500)})();";
