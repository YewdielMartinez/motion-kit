import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { flowInMenu } from '../../motion/entrances';
import { createDialog } from '../dialog/engine';

/*
 * Popover: an interactive panel anchored to its trigger, on the same anchored
 * dialog surface as menu and color-picker. It grows out of the trigger
 * (motion/morph.ts container transform) while its content flows in like a
 * menu's options (from 90 % out of a 4 px blur, 40 ms apart), folds back into
 * the trigger on close, closes with Escape, a click outside or any
 * [data-mk-close] inside, and gives the focus back to the trigger. A
 * dialog[data-mk-popover-panel] is used as it is; [data-mk-popover-content] is
 * moved into a dialog the engine creates and put back on destroy.
 */

export interface PopoverOptions {
  /** Accessible name of the panel (default: the trigger's text). */
  label?: string;
  onOpenChange?: (open: boolean) => void;
}

export interface PopoverInstance extends Instance {
  open(): void;
  close(): void;
  toggle(): void;
  readonly isOpen: boolean;
  /** The panel (a <dialog>). */
  readonly panel: HTMLElement | null;
}

let sequence = 0;

export function createPopover(root: HTMLElement | null, options: PopoverOptions = {}): PopoverInstance {
  const inertInstance = inert<PopoverInstance>({ open() {}, close() {}, toggle() {}, isOpen: false, panel: null });
  if (!root) return inertInstance;
  let dialog = root.querySelector<HTMLDialogElement>('dialog[data-mk-popover-panel]');
  const content = dialog ? null : root.querySelector<HTMLElement>('[data-mk-popover-content]');
  const trigger =
    root.querySelector<HTMLElement>('[data-mk-popover-trigger]') ??
    [...root.querySelectorAll<HTMLElement>('button, a[href], [role="button"]')].find((element) => !dialog?.contains(element) && !content?.contains(element)) ??
    null;
  if (!trigger || (!dialog && !content)) return inertInstance;
  const scope = createScope();

  if (!dialog) {
    // The authored content moves into a dialog in its place, and back on destroy.
    const created = document.createElement('dialog');
    const anchor = content!.nextSibling;
    const parent = content!.parentNode!;
    parent.insertBefore(created, content);
    created.append(content!);
    dialog = created;
    scope.add(() => {
      if (content!.isConnected || created.isConnected) parent.insertBefore(content!, created.isConnected ? created : anchor);
      created.remove();
    });
  }
  const panel = dialog;
  // Classes, not only attributes: the copy that folds back into the trigger on close keeps classes only.
  scope.attr(panel, 'class', [panel.getAttribute('class'), 'mk-dialog', 'mk-popover-panel'].filter(Boolean).join(' '));
  if (!panel.id) scope.attr(panel, 'id', `mk-popover-${++sequence}`);
  if (!panel.hasAttribute('aria-label') && !panel.hasAttribute('aria-labelledby')) scope.attr(panel, 'aria-label', options.label ?? trigger.textContent?.trim() ?? 'Panel');
  scope.attr(trigger, 'aria-haspopup', 'dialog');
  scope.attr(trigger, 'aria-expanded', 'false');
  scope.attr(trigger, 'aria-controls', panel.id);
  scope.attr(root, 'data-mk-ready', '');

  const announce = (open: boolean) => {
    trigger.setAttribute('aria-expanded', String(open));
    options.onOpenChange?.(open);
    root.dispatchEvent(new CustomEvent('mk:open-change', { bubbles: true, detail: { open } }));
  };
  let flow: ReturnType<typeof flowInMenu> = null;
  const surface = createDialog(panel, {
    placement: 'anchor',
    backdrop: false,
    drag: false,
    autoResize: false,
    triggers: false,
    animateContent: false,
    // Like a menu's options: the content flows in while the surface grows out of the trigger.
    onOpen: () => {
      flow?.kill();
      flow = flowInMenu([...panel.children].filter((child) => !child.classList.contains('mk-morph-face')));
      announce(true);
    },
    onClose: () => announce(false),
  });
  scope.add(() => {
    flow?.kill();
    surface.destroy();
  });

  const open = () => {
    if (!surface.isOpen) surface.open(trigger);
  };
  scope.on(trigger, 'click', (event) => {
    event.preventDefault();
    if (surface.isOpen) surface.close();
    else open();
  });

  return {
    open,
    close: () => surface.close(),
    toggle: () => (surface.isOpen ? surface.close() : open()),
    get isOpen() {
      return surface.isOpen;
    },
    panel,
    destroy: () => scope.dispose(),
  };
}
