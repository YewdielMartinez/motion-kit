/** Every recipe returns at least this. `destroy()` is idempotent and leaves the DOM as it found it. */
export interface Instance {
  destroy(): void;
}

export type Cleanup = () => void;

/** Instance returned when a recipe cannot start (missing root or children). */
export const inert = <T extends object = object>(extra?: T): Instance & T =>
  ({ destroy() {}, ...(extra ?? ({} as T)) }) as Instance & T;

const warned = new Set<string>();

/** Warn once per message, so a misconfigured recipe inside a loop does not flood the console. */
export function warnOnce(message: string) {
  if (warned.has(message)) return;
  warned.add(message);
  console.warn(`[motion-kit] ${message}`);
}
