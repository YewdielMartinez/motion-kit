/*
 * The toasts on screen and their timers (Stepbro's toast queue, ported from
 * Kayro). Framework-agnostic: any number of toasters (vanilla, element, React)
 * render the same list. A timer pauses while the deck is open and resumes with
 * what was left. Never put a secret in a message: toasts confirm an action.
 */

export type ToastTone = 'success' | 'error' | 'info' | 'neutral';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  /** The control the toast grows out of. */
  origin?: HTMLElement | null;
  /** ms on screen; 0 keeps it until dismissed. */
  duration?: number;
  tone?: ToastTone;
  action?: ToastAction;
  /** Show the tone's icon (default). */
  icon?: boolean;
}

export interface ToastItem {
  id: number;
  message: string;
  origin: HTMLElement | null;
  duration: number;
  tone: ToastTone;
  action: ToastAction | null;
  icon: boolean;
  closing: boolean;
}

/** At most this many live toasts; older ones leave to make room. */
export const TOAST_LIMIT = 5;

let items: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => {
  for (const listener of listeners) listener();
};

export const getToasts = () => items;

export function subscribeToasts(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function show(message: string, { origin = null, duration = 4000, tone = 'success', action, icon = true }: ToastOptions = {}) {
  const id = nextId++;
  const live = items.filter((item) => !item.closing);
  const extra = new Set(live.slice(0, Math.max(0, live.length - TOAST_LIMIT + 1)).map((item) => item.id));
  items = [
    ...items.map((item) => (extra.has(item.id) ? { ...item, closing: true } : item)),
    { id, message, origin, duration, tone, action: action ?? null, icon, closing: false },
  ];
  emit();
  return id;
}

/** Start the closing animation of a toast. */
export function dismissToast(id: number) {
  const item = items.find((entry) => entry.id === id);
  if (!item || item.closing) return;
  items = items.map((entry) => (entry.id === id ? { ...entry, closing: true } : entry));
  emit();
}

/** Take a toast out of the list (after its exit animation). */
export function removeToast(id: number) {
  toastTimers.clear(id);
  items = items.filter((entry) => entry.id !== id);
  emit();
}

/** Remove every toast at once (no animation). */
export function clearToasts() {
  for (const item of items) toastTimers.clear(item.id);
  items = [];
  emit();
}

/** Show a toast: `toast('Copiado', { origin: button })`. Returns its id. */
export const toast = Object.assign(show, { dismiss: dismissToast, clear: clearToasts });

const running = new Map<number, { handle: ReturnType<typeof setTimeout> | null; remaining: number; started: number }>();

export const toastTimers = {
  start(id: number, duration: number) {
    if (duration <= 0 || running.has(id)) return;
    running.set(id, { handle: setTimeout(() => dismissToast(id), duration), remaining: duration, started: Date.now() });
  },
  pause(id: number) {
    const timer = running.get(id);
    if (!timer?.handle) return;
    clearTimeout(timer.handle);
    timer.remaining = Math.max(0, timer.remaining - (Date.now() - timer.started));
    timer.handle = null;
  },
  resume(id: number) {
    const timer = running.get(id);
    if (!timer || timer.handle) return;
    if (timer.remaining <= 0) {
      dismissToast(id);
      return;
    }
    timer.started = Date.now();
    timer.handle = setTimeout(() => dismissToast(id), timer.remaining);
  },
  clear(id: number) {
    const timer = running.get(id);
    if (timer?.handle) clearTimeout(timer.handle);
    running.delete(id);
  },
};
