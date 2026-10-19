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
