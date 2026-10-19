import type { Cleanup } from './types';

export interface Scope {
  /** Register any cleanup; returns it for convenience. */
  add(fn: Cleanup): Cleanup;
  /** addEventListener that is removed on dispose. */
  on<K extends keyof HTMLElementEventMap>(
    target: EventTarget,
    type: K | (string & {}),
    listener: (event: HTMLElementEventMap[K]) => void,
    options?: AddEventListenerOptions | boolean,
  ): void;
  /** Disconnects the observer on dispose and returns it. */
  observe<O extends { disconnect(): void }>(observer: O): O;
  /** setTimeout that is cleared on dispose. */
  timeout(fn: () => void, ms: number): void;
  /** Set (or remove, with null) an attribute; dispose puts the original value back. */
  attr(el: Element, name: string, value: string | null): void;
  /** Run every cleanup once, newest first. */
  dispose(): void;
  readonly disposed: boolean;
}

/** Collects the side effects of one recipe instance so `destroy()` can undo all of them. */
export function createScope(): Scope {
  const cleanups: Cleanup[] = [];
  const originals = new Map<Element, Map<string, string | null>>();
  let disposed = false;
  return {
    add(fn) {
      cleanups.push(fn);
      return fn;
    },
    on(target, type, listener, options) {
      target.addEventListener(type, listener as EventListener, options);
      cleanups.push(() => target.removeEventListener(type, listener as EventListener, options));
    },
    observe(observer) {
      cleanups.push(() => observer.disconnect());
      return observer;
    },
    timeout(fn, ms) {
      const id = setTimeout(fn, ms);
      cleanups.push(() => clearTimeout(id));
    },
    attr(el, name, value) {
      let saved = originals.get(el);
      if (!saved) originals.set(el, (saved = new Map()));
      if (!saved.has(name)) {
        saved.set(name, el.getAttribute(name));
        cleanups.push(() => {
          const original = saved.get(name);
          if (original === null || original === undefined) el.removeAttribute(name);
          else el.setAttribute(name, original);
        });
      }
      if (value === null) el.removeAttribute(name);
      else el.setAttribute(name, value);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const fn of cleanups.reverse()) fn();
      cleanups.length = 0;
    },
    get disposed() {
      return disposed;
    },
  };
}
