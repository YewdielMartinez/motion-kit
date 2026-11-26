/**
 * Remove inline properties GSAP wrote, without asking GSAP. `gsap.set(el,
 * { clearProps: 'transform' })` measures the element first, and an element
 * that is not rendered (a closed <dialog>, display: none) is moved to the end of
 * the document and back to be measured — which reorders text around it and
 * disconnects custom elements inside. This only edits the style attribute and
 * drops GSAP's cache so the next tween starts from scratch.
 */
export function clearStyles(targets: Iterable<Element>, properties: string[]) {
  for (const element of targets) {
    const style = (element as HTMLElement).style;
    if (!style) continue;
    for (const property of properties) style.removeProperty(property);
    if (element.getAttribute('style') === '') element.removeAttribute('style');
    delete (element as unknown as { _gsap?: unknown })._gsap;
  }
}

/**
 * Give a surface an explicit (no-op) transform before GSAP first reads it. GSAP measures an element with an identity
 * transform and no offsetParent — anything position: fixed, a <dialog> in the top layer — by switching its display to
 * block and back: two recalculations of its whole subtree (≈ 25 ms each for a 3000-node panel, measured) at the start
 * of every open and close. A transform that is not the identity makes it read the matrix directly: a 0.01 px depth,
 * invisible without perspective (a zero translate3d computes to the identity and does not help). MORPH_STYLES clears it.
 */
export function primeTransform(element: HTMLElement) {
  if (!element.style.transform) element.style.transform = 'translateZ(0.01px)';
}

/** What the surface morphs write. */
export const MORPH_STYLES = [
  'transform',
  'translate',
  'rotate',
  'scale',
  'transform-origin',
  'clip-path',
  'opacity',
  'visibility',
  'filter',
  'will-change',
];
