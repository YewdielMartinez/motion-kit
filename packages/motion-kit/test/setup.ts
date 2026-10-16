// jsdom lacks the observers, matchMedia and font loading the recipes rely on.

class NoopObserver {
  constructor(_cb?: unknown, _opts?: unknown) {}
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

const g = globalThis as Record<string, unknown>;
g.IntersectionObserver ??= NoopObserver;
g.ResizeObserver ??= NoopObserver;

/** Tests flip this to exercise the reduced-motion path. */
export const media = { reduced: false };

window.matchMedia = ((query: string) => ({
  matches: query.includes('prefers-reduced-motion: reduce') ? media.reduced : false,
  media: query,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => false,
})) as typeof window.matchMedia;

Object.defineProperty(document, 'fonts', {
  configurable: true,
  value: { ready: Promise.resolve(), status: 'loaded', addEventListener() {}, removeEventListener() {} },
});
