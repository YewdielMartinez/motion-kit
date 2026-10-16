/** Every recipe returns at least this. `destroy()` is idempotent and leaves the DOM as it found it. */
export interface Instance {
  destroy(): void;
}

export type Cleanup = () => void;

/** Instance returned when a recipe cannot start (missing root or children). */
export function inert<T extends Instance = Instance>(extra?: Omit<T, 'destroy'>): T {
  return { destroy() {}, ...extra } as T;
}

const warned = new Set<string>();

/** Warn once per message, so a misconfigured recipe inside a loop does not flood the console. */
export function warnOnce(message: string) {
  if (warned.has(message)) return;
  warned.add(message);
  console.warn(`[motion-kit] ${message}`);
}
