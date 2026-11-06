import { requestFrame } from '../../core/frame';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';

export interface HoverCardOptions {
  openDelay?: number;
  closeDelay?: number;
  /** Preferred side; it flips when the viewport has no room there. */
  placement?: 'top' | 'bottom';
  onOpenChange?: (open: boolean) => void;
}
export interface HoverCardInstance extends Instance {
  open(): void;
  close(): void;
  /** Place the open panel again (after its content changed size). */
  reposition(): void;
  readonly isOpen: boolean;
}
let sequence = 0;
/** Distance kept from the viewport edges. */
const EDGE = 12;
const GAP = 12;
/** Longest fold back into the trigger (the CSS one is .22 s); then it hides anyway. */
const FOLD_MS = 400;

/**
 * Nonmodal preview: pointer, keyboard focus and tap all reveal the same panel.
 * The panel stays inside the viewport: it flips to the other side when its own
 * has no room and shifts sideways (--mk-hover-shift) away from the edges, again
 * on scroll and resize. Opened from the keyboard it appears without the entrance.
 * It grows out of the trigger's centre (--mk-hover-origin-x) and, when the
 * pointer leaves, folds back into it (data-mk-closing, .22 s) before hiding.
 */
export function createHoverCard(root: HTMLElement | null, options: HoverCardOptions = {}): HoverCardInstance {
  const trigger = root?.querySelector<HTMLElement>('[data-mk-hover-trigger]');
  const panel = root?.querySelector<HTMLElement>('[data-mk-hover-panel]');
  if (!root || !trigger || !panel) return inert({ open() {}, close() {}, reposition() {}, isOpen: false });
  const scope = createScope();
  const openDelay = Number.isFinite(options.openDelay) ? Math.max(0, options.openDelay!) : 120;
  const closeDelay = Number.isFinite(options.closeDelay) ? Math.max(0, options.closeDelay!) : 140;
  const preferred = options.placement ?? 'top';
  let opened = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pointerInside = false;
  /** The last input was a pointer (focus that follows a click is not keyboard). */
  let pointerInput = false;
  let id = panel.id;
  if (!id) { do { id = `mk-hover-${++sequence}`; } while (document.getElementById(id)); }
  scope.attr(panel, 'id', id);
  scope.attr(trigger, 'aria-controls', id);
  scope.attr(root, 'data-mk-placement', preferred);
  scope.attr(root, 'data-mk-side', preferred);
  scope.attr(root, 'style', root.getAttribute('style'));
  scope.attr(root, 'data-mk-ready', '');

  /**
   * Where the panel can be seen: the viewport, cut by every ancestor that clips
   * (overflow other than visible), e.g. a card with overflow: hidden. Keeping
   * inside only the viewport let such a card cut the panel at its edge.
   */
  const bounds = () => {
    let left = 0;
    let top = 0;
    let right = innerWidth;
    let bottom = innerHeight;
    for (let node = root.parentElement; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
      const style = getComputedStyle(node);
      // The longhands, or the shorthand where they are not expanded (jsdom).
      const [shortX, shortY = shortX] = (style.overflow || 'visible').trim().split(/\s+/);
      const clipX = (style.overflowX && style.overflowX !== 'visible' ? style.overflowX : shortX) !== 'visible';
      const clipY = (style.overflowY && style.overflowY !== 'visible' ? style.overflowY : shortY) !== 'visible';
      if (!clipX && !clipY) continue;
      const box = node.getBoundingClientRect();
      if (!box.width && !box.height) continue;
      if (clipX) {
        left = Math.max(left, box.left);
        right = Math.min(right, box.right);
      }
      if (clipY) {
        top = Math.max(top, box.top);
        bottom = Math.min(bottom, box.bottom);
      }
    }
    return { left, top, right, bottom };
  };

  const place = () => {
    if (!opened || scope.disposed) return;
    root.style.removeProperty('--mk-hover-shift');
    const anchor = root.getBoundingClientRect();
    // Layout size, not the box on screen: during the entrance the panel is scaled (.7),
    // which made it look narrower and the edge shift too small. (No layout box, e.g.
    // jsdom: the measured box.)
    const measured = panel.offsetWidth ? null : panel.getBoundingClientRect();
    const box = measured ? { width: measured.width, height: measured.height } : { width: panel.offsetWidth, height: panel.offsetHeight };
    const area = bounds();
    const need = box.height + GAP + EDGE;
    const above = anchor.top - area.top;
    const below = area.bottom - anchor.bottom;
    let side = preferred;
    if (preferred === 'top' && above < need && below > above) side = 'bottom';
    if (preferred === 'bottom' && below < need && above > below) side = 'top';
    scope.attr(root, 'data-mk-side', side);
    // The panel starts at the root's left edge; move it back inside the visible area.
    const left = anchor.left;
    let shift = 0;
    if (left + box.width > area.right - EDGE) shift = area.right - EDGE - box.width - left;
    if (left + shift < area.left + EDGE) shift = area.left + EDGE - left;
    if (shift) root.style.setProperty('--mk-hover-shift', `${Math.round(shift)}px`);
    // The panel grows from (and folds back into) the trigger's centre.
    const target = trigger.getBoundingClientRect();
    root.style.setProperty('--mk-hover-origin-x', `${Math.round(target.left + target.width / 2 - (left + shift))}px`);
  };
  let pending: (() => void) | null = null;
  const schedulePlace = () => {
    if (!opened || pending) return;
    pending = requestFrame(() => {
      pending = null;
      place();
    });
  };
  scope.add(() => pending?.());

  const cancel = () => { clearTimeout(timer); timer = undefined; };
  // The fold back into the trigger: the panel stays until its animation ends (or FOLD_MS passes).
  let folding: ReturnType<typeof setTimeout> | undefined;
  const settleFold = () => {
    clearTimeout(folding);
    folding = undefined;
    panel.removeEventListener('animationend', settleFold);
    if (scope.disposed) return;
    scope.attr(root, 'data-mk-closing', null);
    if (!opened) scope.attr(panel, 'hidden', '');
  };
  scope.add(() => {
    clearTimeout(folding);
    panel.removeEventListener('animationend', settleFold);
  });
  const set = (value: boolean) => {
    cancel();
    if (scope.disposed) return;
    const changed = value !== opened;
    opened = value;
    scope.attr(trigger, 'aria-expanded', String(value));
    if (value) {
      if (folding !== undefined) settleFold();
      scope.attr(panel, 'hidden', null);
    } else if (changed && !reduced() && root.dataset.mkInput !== 'keyboard' && !panel.hidden) {
      scope.attr(root, 'data-mk-closing', '');
      panel.addEventListener('animationend', settleFold);
      folding = setTimeout(settleFold, FOLD_MS);
    } else if (folding === undefined) scope.attr(panel, 'hidden', '');
    scope.attr(root, 'data-mk-open', value ? '' : null);
    if (value && changed) {
      scope.attr(root, 'data-mk-input', pointerInput ? 'pointer' : 'keyboard');
      place();
    }
    if (changed) {
      options.onOpenChange?.(value);
      root.dispatchEvent(new CustomEvent('mk:open-change', { bubbles: true, detail: { open: value } }));
    }
  };
  const schedule = (value: boolean, delay: number) => { cancel(); timer = setTimeout(() => set(value), delay); };
  scope.on(root, 'pointerenter', () => { pointerInside = true; pointerInput = true; schedule(true, openDelay); });
  scope.on(root, 'pointerleave', () => {
    pointerInside = false;
    if (!root.contains(document.activeElement)) schedule(false, closeDelay);
  });
  scope.on(root, 'pointerdown', () => { pointerInput = true; });
  scope.on(document, 'keydown', () => { pointerInput = false; }, true);
  scope.on(root, 'focusin', () => set(true));
  scope.on(root, 'focusout', (event) => {
    if (!pointerInside && !root.contains((event as FocusEvent).relatedTarget as Node | null)) schedule(false, closeDelay);
  });
  scope.on(trigger, 'click', () => { pointerInput = true; set(true); });
  scope.on(document, 'pointerdown', (event) => { if (!root.contains(event.target as Node)) set(false); });
  scope.on(root, 'keydown', (event) => {
    if (event.key !== 'Escape' || !opened) return;
    event.preventDefault();
    trigger.focus();
    set(false);
  });
  scope.on(window, 'resize', schedulePlace);
  scope.on(window, 'scroll', schedulePlace, { capture: true, passive: true });
  scope.add(cancel);
  set(false);
  return {
    open: () => set(true),
    close: () => set(false),
    reposition: place,
    get isOpen() { return opened; },
    destroy: () => scope.dispose(),
  };
}
