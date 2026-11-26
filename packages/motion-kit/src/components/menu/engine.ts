import { createScope } from '../../core/scope';
import { gsap } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { TIMING } from '../../core/timing';
import { inert, warnOnce } from '../../core/types';
import { flowInMenu } from '../../motion/entrances';
import type { AnchorPlacement } from '../../motion/anchor';
import { createDialog, type DialogInstance, type DialogOptions } from '../dialog/engine';

/*
 * Options menu: the same surface engine as a dialog, anchored to its
 * button, without a tinted backdrop, on a translucent surface that grows out of
 * the button; its options flow in from 90 % out of a 4 px blur, last first,
 * 40 ms apart, after 0.1 s. Arrow keys, Home and End move between options.
 */

export type MenuDensity = 'comfortable' | 'compact';

export interface MenuOptions extends Omit<DialogOptions, 'placement' | 'backdrop' | 'drag' | 'autoResize' | 'animateContent'> {
  ticket?: boolean;
  /** 'compact': tighter options (36 px); 'comfortable' (default): 48 px. Set on `data-mk-density`. */
  density?: MenuDensity;
  /**
   * Preferred side and alignment next to its button (default 'bottom-start'); it flips to the other side when it does
   * not fit and slides to stay 8 px inside the viewport and the button's clipping ancestors, measured after its
   * options arrive and again whenever they change.
   */
  placement?: AnchorPlacement;
  /** Close after an option is chosen (default). */
  closeOnSelect?: boolean;
  onSelect?: (value: string, item: HTMLElement) => void;
}

export interface MenuInstance extends DialogInstance {
  readonly items: HTMLElement[];
}

const ITEM = '[data-mk-item]';
const FOCUSABLE = 'button:not(:disabled), a[href], input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';
const CHOSEN = ':is([aria-pressed="true"], [aria-checked="true"], [aria-selected="true"], input:checked)';

/**
 * Where the focus starts in a panel without options (swatches, radios, a segmented control): the chosen control,
 * else the first one that takes the focus. A roving group keeps only its chosen radio in the tab order, so that is
 * the one to land on.
 */
function firstControl(dialog: HTMLElement): HTMLElement | null {
  const controls = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE + ', [role="radio"], [role="option"]')].filter(
    (control) => !control.closest('[hidden], [inert]') && control.getAttribute('aria-disabled') !== 'true' && !control.matches('[data-mk-part="close"]'),
  );
  return controls.find((control) => control.matches(CHOSEN)) ?? controls.find((control) => control.matches(FOCUSABLE)) ?? null;
}

export function createMenu(dialog: HTMLElement | null, options: MenuOptions = {}): MenuInstance {
  if (!dialog) {
    warnOnce('menu: missing <dialog> element');
    return inert({
      open() {},
      close() {},
      toggle() {},
      float() {},
      dock() {},
      isOpen: false,
      isFloating: false,
      element: null as unknown as HTMLElement,
      items: [],
    });
  }
  const { closeOnSelect = true } = options;
  const scope = createScope();
  if (options.density === 'compact') scope.attr(dialog, 'data-mk-density', 'compact');
  let ticketAnimation: gsap.core.Timeline | undefined;
  if (options.ticket) {
    scope.attr(dialog, 'data-mk-ticket', '');
    scope.attr(dialog, 'style', dialog.getAttribute('style'));
    for (const item of dialog.querySelectorAll<HTMLElement>(ITEM)) scope.attr(item, 'style', item.getAttribute('style'));
    scope.add(() => ticketAnimation?.kill());
  }
  const items = () => [...dialog.querySelectorAll<HTMLElement>(ITEM)].filter((item) => !item.hasAttribute('disabled') && item.getAttribute('aria-disabled') !== 'true');

  scope.attr(dialog, 'role', 'menu');
  // Options can come and go (frameworks): roles are applied now and on every open.
  const markItems = () => {
    for (const item of dialog.querySelectorAll<HTMLElement>(ITEM)) {
      scope.attr(item, 'role', 'menuitem');
      scope.attr(item, 'tabindex', '-1');
    }
  };
  markItems();

  const surface = createDialog(dialog, {
    ...options,
    placement: 'anchor',
    anchorPlacement: options.placement ?? options.anchorPlacement,
    backdrop: false,
    drag: false,
    autoResize: false,
    animateContent: false,
    onOpen: () => {
      markItems();
      const list = items();
      if (options.ticket && !reduced()) {
        ticketAnimation?.kill();
        ticketAnimation = gsap.timeline()
          .fromTo(dialog, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: TIMING.ticketMenu.open, ease: 'expo.out' })
          .fromTo(list, { yPercent: TIMING.ticketMenu.from }, { yPercent: 0, duration: TIMING.ticketMenu.content, stagger: TIMING.ticketMenu.stagger, ease: 'expo.out' }, 0);
      } else flowInMenu(list);
      (list[0] ?? firstControl(dialog))?.focus({ preventScroll: true });
      options.onOpen?.();
    },
  });

  const select = (item: HTMLElement) => {
    const value = item.dataset.mkValue ?? item.textContent?.trim() ?? '';
    dialog.dispatchEvent(new CustomEvent('mk:select', { bubbles: true, detail: { value, item } }));
    options.onSelect?.(value, item);
    if (closeOnSelect) surface.close();
  };

  scope.on(dialog, 'click', (event) => {
    const item = (event.target as Element | null)?.closest<HTMLElement>(ITEM);
    if (item && dialog.contains(item) && items().includes(item)) select(item);
  });
  scope.on(dialog, 'keydown', (event) => {
    const key = (event as KeyboardEvent).key;
    const list = items();
    if (!list.length) return;
    const at = list.indexOf(document.activeElement as HTMLElement);
    const moves: Record<string, number> = {
      ArrowDown: at < 0 ? 0 : (at + 1) % list.length,
      ArrowUp: at < 0 ? list.length - 1 : (at - 1 + list.length) % list.length,
      Home: 0,
      End: list.length - 1,
    };
    if (key in moves) {
      event.preventDefault();
      list[moves[key]]?.focus();
      return;
    }
    // Buttons and links activate themselves; other items need Enter and Space.
    const target = event.target as HTMLElement;
    if ((key === 'Enter' || key === ' ') && list.includes(target) && !target.matches('button, a[href]')) {
      event.preventDefault();
      select(target);
    }
  });

  return {
    open: surface.open,
    close: surface.close,
    toggle: surface.toggle,
    float: surface.float,
    dock: surface.dock,
    setLabels: (labels) => surface.setLabels?.(labels),
    get isOpen() {
      return surface.isOpen;
    },
    get isFloating() {
      return surface.isFloating;
    },
    get items() {
      return items();
    },
    element: dialog,
    destroy() {
      surface.destroy();
      scope.dispose();
    },
  };
}
