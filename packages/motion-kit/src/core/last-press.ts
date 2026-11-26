/*
 * The control a surface (dialog, menu, drawer) opened by code grows from and is anchored to.
 *
 * The focused element is not enough: a tap does not focus a button in Safari on iOS, so a surface opened from a
 * click handler found no opener there (a menu then opened in the middle of the screen), and a field focused earlier
 * could be taken for it. The control pressed in the last second is the better guess; when it sat inside a surface
 * that has closed since (an option of a menu that opens a second panel), that surface's own opener stands in.
 */

const CONTROL = 'button, a[href], summary, input, select, textarea, [role="button"], [role="menuitem"], [role="tab"], [tabindex]';
const RECENT_MS = 1000;

let pressed: { element: HTMLElement; at: number } | null = null;
let listening = false;
const openers = new WeakMap<Element, HTMLElement | null>();

/** Start following presses (one capture listener for the page, added once). */
export function watchPresses() {
  if (listening || typeof document === 'undefined') return;
  listening = true;
  document.addEventListener(
    'pointerdown',
    (event) => {
      const control = (event.target as Element | null)?.closest?.(CONTROL);
      pressed = control instanceof HTMLElement ? { element: control, at: performance.now() } : null;
    },
    { capture: true, passive: true },
  );
}

/** What a surface opened from, so a surface opened from inside it can find its way back when it has closed. */
export function rememberOpener(surface: Element, opener: HTMLElement | null) {
  openers.set(surface, opener);
}

const shown = (surface: Element) => {
  if (surface.hasAttribute('open')) return true;
  try {
    return surface.matches(':popover-open');
  } catch {
    return false;
  }
};

/** The control pressed in the last second that `surface` should grow from, or null. */
export function recentOpener(surface: Element): HTMLElement | null {
  if (!pressed || performance.now() - pressed.at > RECENT_MS) return null;
  let control: HTMLElement | null = pressed.element;
  for (let hops = 0; control && hops < 4; hops++) {
    if (!control.isConnected || surface.contains(control)) return null;
    const host: Element | null = control.closest('dialog, [popover]');
    if (!host || shown(host)) return control;
    control = openers.get(host) ?? null;
  }
  return null;
}
