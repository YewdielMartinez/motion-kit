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
  const set = (value: boolean) => { if (!scope.disposed) { expanded = value; scope.attr(root, 'data-mk-expanded', value ? '' : null); } };
  scope.on(root, 'pointerenter', () => { pointer = true; set(true); });
  scope.on(root, 'pointerleave', () => { pointer = false; if (!root.contains(document.activeElement)) set(false); });
  scope.on(root, 'focusin', () => set(true));
  scope.on(root, 'focusout', (event) => { if (!pointer && !root.contains((event as FocusEvent).relatedTarget as Node | null)) set(false); });
  return { expand: () => set(true), collapse: () => set(false), get expanded() { return expanded; }, destroy: () => scope.dispose() };
}
