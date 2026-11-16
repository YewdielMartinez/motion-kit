import { createScope } from '../../core/scope';
import { inert, warnOnce } from '../../core/types';
import { createDialog, type DialogInstance, type DialogOptions } from '../dialog/engine';

/*
 * Drawer: the dialog engine (native <dialog>, focus, Escape, backdrop, return
 * to the opener, data-mk-close/[data-mk-part="close"] buttons) as a side panel
 * that slides in from the left or right on the sheet curve, or a bottom sheet
 * (the existing sheet variant, with drag to dismiss). Modal drawers lock the
 * page scroll while open. Parts: header, title, description, body, footer, close.
 */

export type DrawerSide = 'left' | 'right' | 'bottom';

export interface DrawerOptions extends Omit<DialogOptions, 'variant' | 'placement' | 'float' | 'anchor' | 'animateContent'> {
  side?: DrawerSide;
}

export type DrawerInstance = DialogInstance;

export function createDrawer(dialog: HTMLElement | null, options: DrawerOptions = {}): DrawerInstance {
  if (!dialog) {
    warnOnce('drawer: missing <dialog> element');
    return inert({ open() {}, close() {}, toggle() {}, float() {}, dock() {}, isOpen: false, isFloating: false, element: null as unknown as HTMLElement });
  }
  const scope = createScope();
  const side: DrawerSide = options.side === 'left' || options.side === 'bottom' ? options.side : 'right';
  const { side: _side, ...rest } = options;
  scope.attr(dialog, 'data-mk-drawer', side);
  const surface = createDialog(dialog, {
    ...rest,
    variant: side === 'bottom' ? 'sheet' : 'drawer',
    // Side panels are full height: they do not resize or drag down.
    autoResize: side === 'bottom' ? options.autoResize : false,
    drag: side === 'bottom' ? options.drag ?? true : false,
    float: false,
  });
  return {
    open: surface.open,
    close: surface.close,
    toggle: surface.toggle,
    float() {},
    dock() {},
    setLabels: (labels) => surface.setLabels?.(labels),
    get isOpen() {
      return surface.isOpen;
    },
    get isFloating() {
      return false;
    },
    element: dialog,
    destroy() {
      surface.destroy();
      scope.dispose();
    },
  };
}
