import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { TIMING } from '../../core/timing';
import { inert, warnOnce, type Cleanup, type Instance } from '../../core/types';
import { MORPH_STYLES, clearStyles, primeTransform } from '../../core/styles';
import { anchorSurface, clearAnchor, type AnchorPlacement } from '../../motion/anchor';
import { recentOpener, rememberOpener, watchPresses } from '../../core/last-press';
import { attachDragDismiss } from '../../motion/drag-dismiss';
import {
  attachFloating,
  dockWindow,
  floatingAvailable,
  forgetFloat,
  liftWindow,
  savedFloat,
  unplaceWindow,
} from '../../motion/floating';
import { isMorphing, morphClose, morphCloseWithGhost, morphOpen, releaseShared, showOrigin, stopMorph, type CloseContent, type SharedSplit } from '../../motion/morph';
import { shareEpoch } from '../../motion/shared';
import { pushUnderlay, releaseUnderlay, sheetClose, sheetOpen, slideClose, slideOpen } from '../../motion/sheet';
import { closeModal, fadeBackdrop, openModal } from '../../motion/surface';
import { createScrollArea, type ScrollAreaInstance } from '../scroll-area/engine';

/*
 * Dialog on a native <dialog> (focus trap, Escape, top layer): the
 * control that opened it turns into it and it folds back into that control
 * (morph or liquid) over a backdrop tinted on the signature curve. It eases to
 * new heights (auto-resize), can be dragged away (> 100 px) and, on desktop,
 * lifted into a floating window by its handle. Parts: [data-mk-part] header,
 * title, description, body, footer, close, handle.
 */

/** drawer: slides in from its side (data-mk-drawer="left|right", see createDrawer). */
export type DialogVariant = 'morph' | 'liquid' | 'sheet' | 'drawer';
export type DialogPlacement = 'center' | 'anchor' | 'side';

export interface DialogLabels {
  close?: string;
  float?: string;
  dock?: string;
}

export interface DialogOptions {
  /** morph (default), liquid, or sheet: rises from the bottom and pushes [data-mk-underlay] back. */
  variant?: DialogVariant;
  placement?: DialogPlacement;
  /**
   * placement 'anchor': what to place it against, read on open, on resize, on scroll and when its content resizes
   * (default: the opener). An element also bounds it by its clipping ancestors.
   */
  anchor?: HTMLElement | (() => DOMRect | null | undefined);
  /** placement 'anchor': preferred side and alignment, flipped and shifted to stay visible (default 'bottom-start'). */
  anchorPlacement?: AnchorPlacement;
  /**
   * false: opens without moving the focus and gives none back on close (suggestions that follow typing). Non-modal,
   * it opens as a manual popover (no focus steps), anchored on phones too, and closes with Escape or a press outside.
   */
  focus?: boolean;
  /** Tinted backdrop; false leaves it transparent (menus). */
  backdrop?: boolean;
  closeOnBackdrop?: boolean;
  /** Drag (or wheel) down to dismiss. */
  drag?: boolean;
  /** A key turns on the floating window (desktop) and remembers its place. */
  float?: string | false;
  autoResize?: boolean;
  /** `[data-mk-open="<id>"]` buttons open it: true uses the dialog's id; a string names another id; false: none. */
  triggers?: boolean | string;
  /** Modal (default) or a non-modal dialog. */
  modal?: boolean;
  labels?: DialogLabels;
  /** Grow the content with the surface (default). Menus turn it off and cascade their items instead. */
  animateContent?: boolean;
  /**
   * How `data-mk-shared` pieces travel into the dialog when a piece does not say (`data-mk-shared-split`, `data-mk-shared-fade`):
   * 'none' (default) the whole text flies as one block; 'words' / 'chars' every piece flies to its place; 'auto' words for long
   * text, characters up to 24; 'fade' the two representations cross-fade. Also `--mk-dialog-shared-split` on the dialog or an ancestor.
   */
  sharedSplit?: SharedSplit;
  /** Seconds between split pieces (default .02 per word, .008 per character); also `--mk-dialog-shared-stagger` (`20ms`). */
  sharedStagger?: number;
  /** `data-mk-shared` pieces travel between opener and dialog (default; off for placement 'side' and drawers). */
  shared?: boolean;
  /**
   * What the content does while it folds back: 'blur' (fades, rounds and blurs 32 px; the default), 'fade' (only fades;
   * the default for placement 'side' and drawers) or 'none' (follows the shape; the default with animateContent false).
   */
  closeContent?: CloseContent;
  onOpen?: () => void;
  /** As soon as it closes, whatever closed it: the focus is back and the page takes input; the close animation may still run. */
  onClose?: () => void;
  /** When the close animation has finished (at once without one). Also the `mk:after-close` event. Not after destroy(). */
  onAfterClose?: () => void;
}

export interface DialogInstance extends Instance {
  /** `origin`: the control it grows from; omitted, the control pressed in the last second (else the focused one); null, none (scale-in). */
  open(origin?: HTMLElement | null): void;
  close(): void;
  toggle(origin?: HTMLElement | null): void;
  float(): void;
  dock(): void;
  /** New texts for the close button and the float handle; open or not, applied in place (missing ones keep the default). */
  setLabels?(labels: DialogLabels): void;
  readonly isOpen: boolean;
  readonly isFloating: boolean;
  readonly element: HTMLElement;
}

export const DEFAULT_DIALOG_LABELS: Required<DialogLabels> = { close: 'Cerrar', float: 'Ventana flotante', dock: 'Volver a su sitio' };

/** The defaults with the texts given (empty or non-text entries are ignored). */
export function fillDialogLabels(labels?: DialogLabels | null): Required<DialogLabels> {
  const filled = { ...DEFAULT_DIALOG_LABELS };
  for (const key of Object.keys(filled) as (keyof DialogLabels)[]) {
    const value = labels?.[key];
    if (typeof value === 'string' && value) filled[key] = value;
  }
  return filled;
}
const FIELDS = '[autofocus], input:not([type="hidden"]):not(:disabled), textarea:not(:disabled), select:not(:disabled)';
const CORNERS = ['tl', 'tr', 'bl', 'br'] as const;
let uid = 0;

const part = (dialog: HTMLElement, name: string) => dialog.querySelector<HTMLElement>(`[data-mk-part="${name}"]`);

export function createDialog(dialog: HTMLElement | null, options: DialogOptions = {}): DialogInstance {
  if (!dialog) {
    warnOnce('dialog: missing <dialog> element');
    return inert({ open() {}, close() {}, toggle() {}, float() {}, dock() {}, isOpen: false, isFloating: false, element: null as unknown as HTMLElement });
  }
  registerMotion();
  watchPresses();
  const {
    variant = 'morph',
    placement = 'center',
    backdrop = true,
    closeOnBackdrop = true,
    drag = true,
    float: floatKey = false,
    autoResize = true,
    triggers = true,
    modal = true,
  } = options;
  const labels = fillDialogLabels(options.labels);
  const liquid = variant === 'liquid';
  const sheet = variant === 'sheet';
  const drawer = variant === 'drawer';
  // Large side panels skip the dearest effects by default: the content's 32 px blur and the travelling text.
  const panel = drawer || placement === 'side';
  const closeContent: CloseContent = options.closeContent ?? (options.animateContent === false ? 'none' : panel ? 'fade' : 'blur');
  const sharedOptions = { split: options.sharedSplit, stagger: options.sharedStagger, off: options.shared === undefined ? panel : !options.shared };
  const scope = createScope();
  /** Effects that live while it is open. */
  let session: Cleanup[] = [];
  let opener: HTMLElement | null = null;
  let isOpen = false;
  let closing = false;
  let floating = false;
  /**
   * Lifting and docking swap modal ↔ popover: the native `close` events they cause
   * (queued, so they arrive later) are not the person closing it.
   */
  let ownCloses = 0;
  const closeNatively = () => {
    if (!dialog.hasAttribute('open')) return;
    ownCloses += 1;
    closeModal(dialog as HTMLDialogElement);
  };
  let destroyed = false;
  /** destroy() is under way: the page behind comes back at once. */
  let tearingDown = false;

  if (placement !== 'center') scope.attr(dialog, 'data-mk-placement', placement);
  if (!backdrop) scope.attr(dialog, 'data-mk-backdrop', 'none');
  scope.attr(dialog, 'data-mk-variant', variant);
  const title = part(dialog, 'title');
  if (title && !dialog.hasAttribute('aria-label') && !dialog.hasAttribute('aria-labelledby')) {
    if (!title.id) scope.attr(title, 'id', `mk-dialog-title-${++uid}`);
    scope.attr(dialog, 'aria-labelledby', title.id);
  }
  const description = part(dialog, 'description');
  if (description && !dialog.hasAttribute('aria-describedby')) {
    if (!description.id) scope.attr(description, 'id', `mk-dialog-description-${++uid}`);
    scope.attr(dialog, 'aria-describedby', description.id);
  }
  const closeButton = part(dialog, 'close');
  const namesClose = Boolean(closeButton && !closeButton.hasAttribute('aria-label') && !closeButton.textContent?.trim());
  if (closeButton && namesClose) scope.attr(closeButton, 'aria-label', labels.close);
  const handle = floatKey ? part(dialog, 'handle') : null;
  if (handle) {
    scope.attr(handle, 'data-mk-no-drag', '');
    scope.attr(handle, 'aria-pressed', 'false');
    scope.attr(handle, 'aria-label', labels.float);
  }
  const corners: HTMLElement[] = [];
  if (floatKey) {
    for (const corner of CORNERS) {
      const element = document.createElement('span');
      element.className = 'mk-float-corner';
      element.dataset.mkFloatCorner = corner;
      element.dataset.mkNoDrag = '';
      element.setAttribute('aria-hidden', 'true');
      dialog.append(element);
      corners.push(element);
    }
    scope.add(() => corners.forEach((corner) => corner.remove()));
  }

  const emit = (type: string, cancelable = false, detail: Record<string, unknown> = {}) =>
    dialog.dispatchEvent(new CustomEvent(type, { bubbles: true, cancelable, detail: { dialog, ...detail } }));

  const endSession = () => {
    for (const cleanup of session.splice(0).reverse()) cleanup();
  };

  const settleFloating = () => {
    if (!floating) return;
    floating = false;
    if (typeof dialog.hidePopover === 'function' && dialog.hasAttribute('popover')) {
      try {
        dialog.hidePopover();
      } catch {
        // Already hidden.
      }
    }
    dialog.removeAttribute('popover');
    unplaceWindow(dialog);
    if (handle) {
      handle.setAttribute('aria-pressed', 'false');
      handle.setAttribute('aria-label', labels.float);
    }
  };

  /** Closed without our animation (owner, form[method=dialog], destroy). */
  const closedQuietly = () => {
    stopMorph(dialog);
    endSession();
    isOpen = false;
    closing = false;
    showOrigin(opener);
    releaseShared(opener);
    emit('mk:closed');
    // destroy() is not a close: a React StrictMode remount would read it as one and close the dialog it rebuilds.
    if (!tearingDown) options.onClose?.();
  };

  const lift = () => {
    if (!floatKey || floating || !isOpen || !floatingAvailable()) return;
    const box = dialog.getBoundingClientRect();
    const rect = savedFloat(floatKey) ?? { top: box.top, left: box.left, width: box.width, height: box.height };
    const focused = document.activeElement;
    // Its backdrop leaves as the window lifts off the page.
    const backdropStyle = getComputedStyle(dialog, '::backdrop');
    const veil = document.createElement('div');
    veil.setAttribute('aria-hidden', 'true');
    Object.assign(veil.style, {
      position: 'fixed',
      inset: '0',
      background: backdropStyle.background || backdropStyle.backgroundColor,
      backdropFilter: backdropStyle.backdropFilter,
      pointerEvents: 'none',
    });
    closeNatively();
    document.body.append(veil);
    dialog.setAttribute('popover', 'manual');
    if (typeof dialog.showPopover === 'function') dialog.showPopover();
    else openModal(dialog, false);
    liftWindow(dialog, rect);
    gsap.to(veil, { opacity: 0, duration: reduced() ? 0 : TIMING.float.shadow, ease: EASE.signature, onComplete: () => veil.remove() });
    floating = true;
    if (handle) {
      handle.setAttribute('aria-pressed', 'true');
      handle.setAttribute('aria-label', labels.dock);
    }
    showOrigin(opener, { fade: true });
    if (focused instanceof HTMLElement && dialog.contains(focused)) focused.focus();
  };

  const dock = () => {
    if (!floatKey || !floating) return;
    const box = dialog.getBoundingClientRect();
    const focused = document.activeElement;
    floating = false;
    if (typeof dialog.hidePopover === 'function') dialog.hidePopover();
    dialog.removeAttribute('popover');
    closeNatively();
    openModal(dialog, modal);
    dockWindow(dialog, { top: box.top, left: box.left, width: box.width, height: box.height });
    if (backdrop) void fadeBackdrop(dialog, 'in');
    forgetFloat(floatKey);
    if (handle) {
      handle.setAttribute('aria-pressed', 'false');
      handle.setAttribute('aria-label', labels.float);
    }
    if (focused instanceof HTMLElement && dialog.contains(focused)) focused.focus();
  };

  const takeFocus = options.focus !== false;
  const anchorElement = () => (typeof options.anchor === 'function' ? null : (options.anchor ?? opener));
  const anchorBox = () => {
    if (typeof options.anchor === 'function') return options.anchor();
    const element = anchorElement();
    return element?.isConnected ? element.getBoundingClientRect() : null;
  };
  const place = () => anchorSurface(dialog, anchorBox(), undefined, { placement: options.anchorPlacement, clip: anchorElement(), phone: !takeFocus });
  /** Non-modal without focus: a manual popover, which (unlike show()) runs no focus steps. */
  let shownAsPopover = false;
  const showSurface = () => {
    if (!takeFocus && !modal && typeof dialog.showPopover === 'function') {
      try {
        dialog.setAttribute('popover', 'manual');
        dialog.showPopover();
        shownAsPopover = true;
        return;
      } catch {
        dialog.removeAttribute('popover');
      }
    }
    openModal(dialog, modal);
  };
  const hideSurface = () => {
    if (shownAsPopover) {
      shownAsPopover = false;
      try {
        dialog.hidePopover();
      } catch {
        // Already hidden.
      }
      dialog.removeAttribute('popover');
      return;
    }
    // Counted as ours: the native `close` event comes later (a queued task), and if the dialog has been opened again
    // by then it must not read as someone else closing it.
    closeNatively();
  };

  const startSession = () => {
    if (drawer && modal) {
      const root = document.documentElement;
      const overflow = root.style.overflow;
      root.style.overflow = 'hidden';
      session.push(() => {
        root.style.overflow = overflow;
        if (root.getAttribute('style') === '') root.removeAttribute('style');
      });
    }
    if (sheet) {
      const behind = [...document.querySelectorAll<HTMLElement>('[data-mk-underlay]')];
      pushUnderlay(behind);
      const root = document.documentElement;
      const overflow = root.style.overflow;
      root.style.overflow = 'hidden';
      session.push(() => {
        root.style.overflow = overflow;
        if (root.getAttribute('style') === '') root.removeAttribute('style');
        releaseUnderlay(behind, !tearingDown);
      });
    }
    if (autoResize && typeof ResizeObserver === 'function') {
      let last = dialog.offsetHeight;
      let resizing: gsap.core.Tween | null = null;
      const observer = new ResizeObserver(() => {
        if (resizing?.isActive()) return;
        const next = dialog.offsetHeight;
        const previous = last;
        last = next;
        // A floating window's size is the person's, not its content's.
        if (floating || Math.abs(next - previous) < 2 || !previous || isMorphing(dialog) || reduced()) return;
        resizing = gsap.fromTo(
          dialog,
          { height: previous },
          {
            height: next,
            duration: TIMING.dialog.autoResize,
            ease: EASE.signature,
            clearProps: 'height',
            onComplete: () => {
              last = dialog.offsetHeight;
            },
          },
        );
      });
      observer.observe(dialog);
      session.push(() => {
        observer.disconnect();
        resizing?.kill();
        clearStyles([dialog], ['height']);
      });
    }
    if (drag) {
      session.push(
        attachDragDismiss(dialog, {
          canDrag: () => !isMorphing(dialog) && !floating && !closing && isOpen,
          onDismiss: () => close(true),
        }),
      );
    }
    if (placement === 'anchor') {
      // Placed again whenever its size or its opener's place can change: content that arrives later, resize, scroll.
      const replace = () => {
        if (isOpen && !floating && !closing) place();
      };
      const onScroll = (event: Event) => {
        if (event.target instanceof Node && dialog.contains(event.target)) return;
        replace();
      };
      addEventListener('resize', replace);
      document.addEventListener('scroll', onScroll, { capture: true, passive: true });
      let observer: ResizeObserver | null = null;
      if (typeof ResizeObserver === 'function') {
        observer = new ResizeObserver(replace);
        observer.observe(dialog);
      }
      session.push(() => {
        removeEventListener('resize', replace);
        document.removeEventListener('scroll', onScroll, { capture: true });
        observer?.disconnect();
        clearAnchor(dialog);
      });
    }
    if (!takeFocus) {
      // Focus stays outside (an input), so Escape and presses outside are heard on the document.
      const onKey = (event: KeyboardEvent) => {
        if (event.key !== 'Escape' || !isOpen || closing) return;
        event.preventDefault();
        close();
      };
      const onPress = (event: Event) => {
        const target = event.target instanceof Node ? event.target : null;
        if (!target || dialog.contains(target) || opener?.contains(target) || anchorElement()?.contains(target)) return;
        close();
      };
      document.addEventListener('keydown', onKey, true);
      document.addEventListener('pointerdown', onPress, true);
      session.push(() => {
        document.removeEventListener('keydown', onKey, true);
        document.removeEventListener('pointerdown', onPress, true);
      });
    }
    if (floatKey && handle) {
      session.push(attachFloating(dialog, { key: floatKey, handle, corners, isFloating: () => floating, float: lift, dock }));
      const onResize = () => {
        if (floating && !floatingAvailable()) dock();
      };
      addEventListener('resize', onResize);
      session.push(() => removeEventListener('resize', onResize));
    }
  };

  const open = (origin?: HTMLElement | null) => {
    if (destroyed || isOpen) return;
    // Opened again while the last close still plays on the element: that close stops where it is.
    abortHeld();
    const active = document.activeElement;
    // undefined: the control pressed just now (a tap does not focus a button on iOS), else the focused one;
    // null: no opener at all.
    const focused = active instanceof HTMLElement && active !== document.body && !dialog.contains(active) ? active : null;
    opener = origin !== undefined ? origin : (recentOpener(dialog) ?? focused);
    rememberOpener(dialog, opener);
    closing = false;
    isOpen = true;
    showSurface();
    if (placement === 'anchor') place();
    if (backdrop && modal) void fadeBackdrop(dialog, 'in');
    if (sheet) sheetOpen(dialog);
    else if (drawer) slideOpen(dialog);
    else {
      morphOpen(dialog, opener, {
        hideOrigin: takeFocus,
        liquid,
        content: options.animateContent === false ? ':scope > :not(*)' : undefined,
        shared: sharedOptions,
      });
    }
    startSession();
    attachScroll();
    // Forms start at their first field (after showModal: a closed dialog cannot take focus).
    if (takeFocus) dialog.querySelector<HTMLElement>(FIELDS)?.focus({ preventScroll: true });
    emit('mk:open', false, { origin: opener });
    options.onOpen?.();
  };

  const afterClose = () => {
    emit('mk:after-close');
    options.onAfterClose?.();
  };
  const closeSeconds = () => (sheet ? TIMING.sheet.close : drawer ? TIMING.sheet.close * 0.8 : TIMING.dialog.close);

  /**
   * A close playing on the element itself, as Melonmind's ModalHost does: the <dialog> stays where it is (modal, in the
   * top layer) but inert while it folds away, closes for real when the animation ends, and the focus returns then.
   * No copy and no change of layer: nothing is cloned, no style sheet is read and the panel is not laid out again,
   * which a large panel paid for on every close. Its own ::backdrop fades meanwhile.
   */
  let held: { stop(reopen: boolean): void } | null = null;
  /** reopen: it opens again at once (the element stays open); otherwise it closes now (destroy). */
  const abortHeld = (reopen = true) => {
    const current = held;
    held = null;
    current?.stop(reopen);
  };
  const holdAndAnimate = (inPlace: boolean): boolean => {
    if (reduced() || floating || shownAsPopover || !dialog.hasAttribute('open')) return false;
    const from = opener;
    const epoch = shareEpoch(from);
    // The session ends now (the page scrolls again, an underlay comes back). Its cleanup also clears an anchored
    // place, which the element keeps until it has gone: the style it ends with is put back afterwards.
    const during = dialog.getAttribute('style');
    endSession();
    const after = dialog.getAttribute('style');
    if (during === null) dialog.removeAttribute('style');
    else dialog.setAttribute('style', during);
    // Nothing inside answers while it folds away. A guard, not `inert` or `pointer-events`: those are inherited, and
    // switching one restyles every node of the panel (two full recalcs of a 3000-node panel, measured, per close).
    const guard = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
    };
    const GUARDED = ['pointerdown', 'pointerup', 'click', 'dblclick', 'keydown', 'keyup', 'input', 'beforeinput', 'wheel', 'touchstart'] as const;
    for (const type of GUARDED) dialog.addEventListener(type, guard, { capture: true, passive: false });
    if (dialog.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    dialog.setAttribute('data-mk-closing', '');
    let fade: Animation | null = null;
    if (backdrop && modal && typeof dialog.animate === 'function') {
      try {
        // power3.in, as the close always faded its backdrop.
        fade = dialog.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: closeSeconds() * 1000,
          easing: 'cubic-bezier(.55,.055,.675,.19)',
          fill: 'forwards',
          pseudoElement: '::backdrop',
        });
      } catch {
        fade = null;
      }
    }
    let tween: gsap.core.Animation | null = null;
    const release = (reopen: boolean) => {
      fade?.cancel();
      for (const type of GUARDED) dialog.removeEventListener(type, guard, { capture: true });
      dialog.removeAttribute('data-mk-closing');
      // Every write first and the native close last, with no read in between: one style pass over the panel, not two.
      if (!reopen) {
        if (after === null) dialog.removeAttribute('style');
        else dialog.setAttribute('style', after);
      }
      clearStyles([dialog], MORPH_STYLES);
      if (!reopen) closeNatively();
      showOrigin(from);
      // Opened again from the same control meanwhile: its pieces belong to that open, not ours to release.
      if (shareEpoch(from) === epoch) releaseShared(from);
      if (!reopen && takeFocus && from?.isConnected) {
        const active = document.activeElement;
        if (!active || active === document.body || dialog.contains(active)) from.focus();
      }
    };
    const hold = {
      stop(reopen: boolean) {
        stopMorph(dialog);
        tween?.kill();
        gsap.killTweensOf(dialog);
        release(reopen);
      },
    };
    const done = () => {
      if (held !== hold) return;
      held = null;
      release(false);
      afterClose();
    };
    held = hold;
    if (sheet || drawer) primeTransform(dialog);
    if (sheet) tween = gsap.to(dialog, { yPercent: 100, duration: TIMING.sheet.close, ease: EASE.sheet, onComplete: done });
    else if (drawer) {
      const side = dialog.dataset.mkDrawer === 'left' ? -1 : 1;
      tween = gsap.to(dialog, { xPercent: 104 * side, duration: TIMING.sheet.close * 0.8, ease: 'power3.in', onComplete: done });
    } else {
      showOrigin(from, { fade: true });
      morphClose(dialog, inPlace ? null : from, done, { liquid, shared: sharedOptions, closeContent });
    }
    return true;
  };

  /**
   * Animated close. isOpen, mk:closed and onClose come at once; the element folds into the opener, then closes and
   * gives the focus back (mk:after-close, onAfterClose).
   */
  const close = (inPlace = false) => {
    if (destroyed || !isOpen || closing) return;
    if (!emit('mk:close', true, { inPlace })) return;
    closing = true;
    const playing = holdAndAnimate(inPlace);
    if (!playing) {
      // A floating window or reduced motion: an inert copy plays the close (none with reduced motion), as before.
      if (sheet) sheetClose(dialog, { inPlace });
      else if (drawer) slideClose(dialog);
      else morphCloseWithGhost(dialog, opener, { inPlace, liquid, shared: sharedOptions });
      endSession();
      if (floating) settleFloating();
      hideSurface();
    }
    isOpen = false;
    closing = false;
    if (!playing && takeFocus && opener?.isConnected) opener.focus();
    emit('mk:closed');
    options.onClose?.();
    if (!playing) {
      if (reduced()) afterClose();
      else
        gsap.delayedCall(closeSeconds(), () => {
          if (!destroyed && !isOpen) afterClose();
        });
    }
  };

  scope.on(dialog, 'cancel', (event) => {
    event.preventDefault();
    close();
  });
  scope.on(dialog, 'close', () => {
    if (ownCloses > 0) {
      ownCloses -= 1;
      return;
    }
    // A native close we did not start (form method="dialog", dialog.close()).
    if (!isOpen || closing) return;
    closedQuietly();
  });
  scope.on(dialog, 'keydown', (event) => {
    // A floating (non-modal) window still closes with Escape.
    if ((event as KeyboardEvent).key === 'Escape' && floating) {
      event.preventDefault();
      close();
    }
  });
  scope.on(dialog, 'click', (event) => {
    const target = event.target as Element | null;
    if (target?.closest('[data-mk-part="close"], [data-mk-close]') && dialog.contains(target)) {
      close();
      return;
    }
    if (target !== dialog || !closeOnBackdrop || floating) return;
    const mouse = event as MouseEvent;
    const box = dialog.getBoundingClientRect();
    if (mouse.clientX < box.left || mouse.clientX > box.right || mouse.clientY < box.top || mouse.clientY > box.bottom) close();
  });
  const triggerId = triggers === true ? dialog.id : triggers || '';
  if (triggerId) {
    const selector = `[data-mk-open="${typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(triggerId) : triggerId}"]`;
    scope.on(document, 'click', (event) => {
      const trigger = (event.target as Element | null)?.closest<HTMLElement>(selector);
      if (!trigger || dialog.contains(trigger)) return;
      event.preventDefault();
      if (isOpen) close();
      else open(trigger);
    });
  }
  dialog.dataset.mkReady = '';

  /**
   * A long body scrolls under the kit's bar instead of the system's, along the body's box between header and footer
   * (out of assistive tech, like the system bar; the body keeps its own focus behaviour). Content can swap the body.
   */
  let bodyScroll: { body: HTMLElement; area: ScrollAreaInstance } | null = null;
  function attachScroll() {
    const body = part(dialog!, 'body');
    if (bodyScroll && bodyScroll.body === body) return bodyScroll.area.refresh();
    bodyScroll?.area.destroy();
    bodyScroll = body ? { body, area: createScrollArea(dialog, { viewport: body, axis: 'y', focusable: false, decorative: true }) } : null;
  }
  attachScroll();
  scope.add(() => bodyScroll?.area.destroy());

  return {
    open,
    close: () => close(),
    toggle: (origin?: HTMLElement | null) => (isOpen ? close() : open(origin)),
    float: lift,
    dock,
    setLabels(next: DialogLabels) {
      Object.assign(labels, fillDialogLabels(next));
      if (closeButton && namesClose) closeButton.setAttribute('aria-label', labels.close);
      if (handle) handle.setAttribute('aria-label', floating ? labels.dock : labels.float);
    },
    get isOpen() {
      return isOpen;
    },
    get isFloating() {
      return floating;
    },
    element: dialog,
    destroy() {
      if (destroyed) return;
      tearingDown = true;
      abortHeld(false);
      if (isOpen) {
        settleFloating();
        closing = true;
        hideSurface();
        closedQuietly();
      }
      destroyed = true;
      endSession();
      // Pieces still travelling back to the opener (a close under way) stop and the opener's text shows.
      releaseShared(opener);
      gsap.killTweensOf(dialog);
      clearStyles([dialog], [...MORPH_STYLES, 'height']);
      scope.dispose();
      delete dialog.dataset.mkReady;
    },
  };
}
