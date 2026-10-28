import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';
import { createMenu, type MenuInstance, type MenuOptions } from '../menu/engine';

/*
 * Context menu: the options menu (same surface, cascade, arrows/Home/End,
 * Enter, Escape, disabled items) opened by a right click at the pointer, by
 * the Menu key or Shift+F10 beside the focused element, or by a long press on
 * touch. It scales in where it opens (no morph from a phantom source), stays
 * inside the viewport and gives focus back to the element focused before it.
 * Inputs and editable text keep the browser's own menu unless overrideEditable.
 * Parts: [data-mk-context-trigger] (else the root) and dialog[data-mk-context-menu].
 */

export interface ContextMenuOptions extends Omit<MenuOptions, 'triggers' | 'anchor'> {
  /** Replace the browser menu on inputs and editable text too. */
  overrideEditable?: boolean;
  /** Touch long press that opens it, in ms (0: off). Default 550. */
  longPress?: number;
  onOpenChange?: (open: boolean) => void;
}

export interface ContextMenuInstance extends Instance {
  /** Open at viewport coordinates; focus returns to `origin` (default: the focused element). */
  openAt(x: number, y: number, origin?: HTMLElement | null): void;
  /** Open beside `origin` (default: the focused element in the trigger, else the trigger). */
  open(origin?: HTMLElement | null): void;
  close(): void;
  readonly isOpen: boolean;
  readonly menu: MenuInstance | null;
}

const TRIGGER = '[data-mk-context-trigger]';
const EDITABLE = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';
const SLOP = 10;

const pointBox = (x: number, y: number) =>
  ({ x, y, left: x, top: y, right: x, bottom: y, width: 0, height: 0, toJSON: () => ({ x, y }) }) as DOMRect;

const focusable = (element: Element | null): element is HTMLElement =>
  element instanceof HTMLElement && element !== document.body && element.isConnected && !element.hasAttribute('disabled') && (element.tabIndex >= 0 || element.matches('a[href], button, input, select, textarea, [tabindex]'));

export function createContextMenu(root: HTMLElement | null, options: ContextMenuOptions = {}): ContextMenuInstance {
  const trigger = root ? (root.matches(TRIGGER) ? root : root.querySelector<HTMLElement>(TRIGGER) ?? root) : null;
  const dialog = root?.querySelector<HTMLElement>('[data-mk-context-menu]') ?? null;
  if (!root || !trigger || !dialog) {
    warnOnce('context-menu: needs a [data-mk-context-menu] <dialog> inside the root');
    return inert({ openAt() {}, open() {}, close() {}, isOpen: false, menu: null });
  }
  const scope = createScope();
  const { overrideEditable = false, longPress = 550, onOpenChange, ...menuOptions } = options;
  let box: DOMRect | null = null;
  let returnTo: HTMLElement | null = null;

  const menu = createMenu(dialog, { ...menuOptions, triggers: false, anchor: () => box });
  scope.add(() => menu.destroy());
  if (!focusable(trigger)) scope.attr(trigger, 'tabindex', '0');
  scope.attr(trigger, 'aria-haspopup', 'menu');
  scope.attr(root, 'data-mk-ready', '');

  const inMenu = (target: EventTarget | null) => target instanceof Node && dialog.contains(target);
  const editable = (target: EventTarget | null) => !overrideEditable && target instanceof Element && Boolean(target.closest(EDITABLE));

  const show = (rect: DOMRect, origin: HTMLElement | null) => {
    if (scope.disposed || menu.isOpen) return;
    box = rect;
    const active = document.activeElement;
    returnTo = origin ?? (focusable(active) && !inMenu(active) ? active : focusable(trigger) ? trigger : null);
    // null: no morph source; the menu scales in where it is placed.
    menu.open(null);
  };
  const openAt = (x: number, y: number, origin?: HTMLElement | null) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    show(pointBox(x, y), origin ?? null);
  };
  const open = (origin?: HTMLElement | null) => {
    const active = document.activeElement;
    const from = origin ?? (active instanceof HTMLElement && trigger.contains(active) && !inMenu(active) ? active : trigger);
    show(from.getBoundingClientRect(), from);
  };

  scope.on(dialog, 'mk:open', () => {
    scope.attr(trigger, 'aria-expanded', 'true');
    onOpenChange?.(true);
  });
  scope.on(dialog, 'mk:closed', () => {
    scope.attr(trigger, 'aria-expanded', null);
    box = null;
    const target = returnTo;
    returnTo = null;
    if (target?.isConnected) target.focus({ preventScroll: true });
    onOpenChange?.(false);
  });

  scope.on(trigger, 'contextmenu', (event) => {
    if (inMenu(event.target)) {
      event.preventDefault();
      return;
    }
    if (editable(event.target)) return;
    event.preventDefault();
    if (menu.isOpen) return;
    const mouse = event as MouseEvent;
    // A keyboard-made contextmenu has no pointer position worth using.
    if (mouse.button === 0 && mouse.clientX === 0 && mouse.clientY === 0) open();
    else openAt(mouse.clientX, mouse.clientY);
  });
  scope.on(trigger, 'keydown', (event) => {
    const key = event as KeyboardEvent;
    if (inMenu(key.target) || !(key.key === 'ContextMenu' || (key.key === 'F10' && key.shiftKey))) return;
    if (editable(key.target)) return;
    key.preventDefault();
    open(key.target instanceof HTMLElement && trigger.contains(key.target) ? key.target : trigger);
  });

  if (longPress > 0) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let start: { x: number; y: number } | null = null;
    const cancel = () => {
      clearTimeout(timer);
      timer = undefined;
      start = null;
    };
    scope.on(trigger, 'pointerdown', (event) => {
      const pointer = event as PointerEvent;
      if (pointer.pointerType !== 'touch' || inMenu(pointer.target) || editable(pointer.target)) return;
      cancel();
      start = { x: pointer.clientX, y: pointer.clientY };
      timer = setTimeout(() => {
        const at = start;
        cancel();
        if (at) openAt(at.x, at.y, focusable(trigger) ? trigger : null);
      }, longPress);
    });
    scope.on(trigger, 'pointermove', (event) => {
      const pointer = event as PointerEvent;
      if (start && Math.hypot(pointer.clientX - start.x, pointer.clientY - start.y) > SLOP) cancel();
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) scope.on(trigger, type, cancel);
    scope.add(cancel);
  }

  return {
    openAt,
    open,
    close: () => menu.close(),
    get isOpen() {
      return menu.isOpen;
    },
    menu,
    destroy: () => scope.dispose(),
  };
}
