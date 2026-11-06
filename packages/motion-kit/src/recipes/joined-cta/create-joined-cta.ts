import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';

export interface JoinedCtaOptions { duration?: number; }
export interface JoinedCtaInstance extends Instance { expand(): void; collapse(): void; readonly expanded: boolean; }

/** Silvia's three contact capsules joining into one. Motion is entirely CSS. */
export function createJoinedCta(root: HTMLElement | null, options: JoinedCtaOptions = {}): JoinedCtaInstance {
  if (!root) return inert({ expand() {}, collapse() {}, expanded: false });
  const scope = createScope();
  let expanded = false;
  let pointer = false;
  scope.attr(root, 'style', root.getAttribute('style'));
  scope.attr(root, 'data-mk-ready', '');
  if (Number.isFinite(options.duration)) root.style.setProperty('--mk-joined-duration', `${Math.max(0, options.duration!)}s`);
  // Joined, the three words read as one phrase: their offsets come from the real
  // text widths, so the spaces are equal and the phrase is centred in any font.
  const words = [...root.children].filter((child): child is HTMLElement => child instanceof HTMLElement).slice(0, 3);
  const measure = () => {
    if (scope.disposed || words.length !== 3 || !root.isConnected) return;
    const width = root.clientWidth;
    if (!width) return;
    const style = getComputedStyle(root);
    const probe = document.createElement('span');
    Object.assign(probe.style, { position: 'absolute', visibility: 'hidden', whiteSpace: 'nowrap', font: style.font, letterSpacing: style.letterSpacing, textTransform: style.textTransform });
    const text = words.map((word) => {
      probe.textContent = word.textContent ?? '';
      root.append(probe);
      const size = probe.getBoundingClientRect().width;
      probe.remove();
      return size;
    });
    const boxes = words.map((word) => word.offsetWidth);
    const gap = parseFloat(style.fontSize) * 0.42;
    const group = text[0]! + text[1]! + text[2]! + gap * 2;
    let cursor = (width - group) / 2;
    let edge = (width - (boxes[0]! + boxes[1]! + boxes[2]!)) / 2;
    words.forEach((_, index) => {
      const target = cursor + text[index]! / 2;
      const centre = edge + boxes[index]! / 2;
      root.style.setProperty(`--mk-joined-x${index + 1}`, `${(target - centre).toFixed(2)}px`);
      cursor += text[index]! + gap;
      edge += boxes[index]!;
    });
  };
  measure();
  if (typeof document !== 'undefined' && document.fonts?.ready) void document.fonts.ready.then(measure);
  if (typeof ResizeObserver === 'function') scope.observe(new ResizeObserver(measure)).observe(root);
  const set = (value: boolean) => { if (!scope.disposed) { expanded = value; scope.attr(root, 'data-mk-expanded', value ? '' : null); } };
  scope.on(root, 'pointerenter', () => { pointer = true; set(true); });
  scope.on(root, 'pointerleave', () => { pointer = false; if (!root.contains(document.activeElement)) set(false); });
  scope.on(root, 'focusin', () => set(true));
  scope.on(root, 'focusout', (event) => { if (!pointer && !root.contains((event as FocusEvent).relatedTarget as Node | null)) set(false); });
  return { expand: () => set(true), collapse: () => set(false), get expanded() { return expanded; }, destroy: () => scope.dispose() };
}
