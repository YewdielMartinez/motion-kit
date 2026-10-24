import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';

export interface HoverCardOptions {
  openDelay?: number;
  closeDelay?: number;
  placement?: 'top' | 'bottom';
  onOpenChange?: (open: boolean) => void;
}
export interface HoverCardInstance extends Instance {
  open(): void;
  close(): void;
  readonly isOpen: boolean;
}
let sequence = 0;

/** Nonmodal preview: pointer, keyboard focus and tap all reveal the same panel. */
export function createHoverCard(root: HTMLElement | null, options: HoverCardOptions = {}): HoverCardInstance {
  const trigger = root?.querySelector<HTMLElement>('[data-mk-hover-trigger]');
  const panel = root?.querySelector<HTMLElement>('[data-mk-hover-panel]');
  if (!root || !trigger || !panel) return inert({ open() {}, close() {}, isOpen: false });
  const scope = createScope();
  const openDelay = Number.isFinite(options.openDelay) ? Math.max(0, options.openDelay!) : 120;
  const closeDelay = Number.isFinite(options.closeDelay) ? Math.max(0, options.closeDelay!) : 140;
  let opened = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pointerInside = false;
  let id = panel.id;
  if (!id) { do { id = `mk-hover-${++sequence}`; } while (document.getElementById(id)); }
  scope.attr(panel, 'id', id);
  scope.attr(trigger, 'aria-controls', id);
  scope.attr(root, 'data-mk-placement', options.placement ?? 'top');
  scope.attr(root, 'data-mk-ready', '');
  const cancel = () => { clearTimeout(timer); timer = undefined; };
  const set = (value: boolean) => {
    cancel();
    if (scope.disposed) return;
    const changed = value !== opened;
    opened = value;
    scope.attr(trigger, 'aria-expanded', String(value));
    scope.attr(panel, 'hidden', value ? null : '');
    scope.attr(root, 'data-mk-open', value ? '' : null);
    if (changed) {
      options.onOpenChange?.(value);
      root.dispatchEvent(new CustomEvent('mk:open-change', { bubbles: true, detail: { open: value } }));
    }
  };
  const schedule = (value: boolean, delay: number) => { cancel(); timer = setTimeout(() => set(value), delay); };
  scope.on(root, 'pointerenter', () => { pointerInside = true; schedule(true, openDelay); });
  scope.on(root, 'pointerleave', () => {
    pointerInside = false;
    if (!root.contains(document.activeElement)) schedule(false, closeDelay);
  });
  scope.on(root, 'focusin', () => set(true));
  scope.on(root, 'focusout', (event) => {
    if (!pointerInside && !root.contains((event as FocusEvent).relatedTarget as Node | null)) schedule(false, closeDelay);
  });
  scope.on(trigger, 'click', () => set(true));
  scope.on(document, 'pointerdown', (event) => { if (!root.contains(event.target as Node)) set(false); });
  scope.on(root, 'keydown', (event) => {
    if (event.key !== 'Escape' || !opened) return;
    event.preventDefault();
    trigger.focus();
    set(false);
  });
  scope.add(cancel);
  set(false);
  return { open: () => set(true), close: () => set(false), get isOpen() { return opened; }, destroy: () => scope.dispose() };
}
