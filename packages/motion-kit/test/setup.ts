// jsdom lacks the observers, matchMedia and font loading the recipes rely on.
// (The CLI tests run in the node environment, where none of this applies.)

/** Tests flip this to exercise the reduced-motion path. */
export const media = { reduced: false };

class NoopObserver {
  constructor(_cb?: unknown, _opts?: unknown) {}
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

if (typeof window !== 'undefined') {
  const g = globalThis as Record<string, unknown>;
  g.IntersectionObserver ??= NoopObserver;
  g.ResizeObserver ??= NoopObserver;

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

  // jsdom has <dialog> without its methods and no popover API: just enough to drive them.
  const dialogProto = HTMLDialogElement.prototype as HTMLDialogElement & Record<string, unknown>;
  if (typeof dialogProto.showModal !== 'function') {
    dialogProto.showModal = function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
      this.dataset.modal = '';
    };
    dialogProto.show = function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    dialogProto.close = function (this: HTMLDialogElement) {
      if (!this.hasAttribute('open')) return;
      this.removeAttribute('open');
      delete this.dataset.modal;
      this.dispatchEvent(new Event('close'));
    };
  }
  const elementProto = HTMLElement.prototype as HTMLElement & Record<string, unknown>;
  if (typeof elementProto.showPopover !== 'function') {
    elementProto.showPopover = function (this: HTMLElement) {
      this.dataset.popoverOpen = '';
    };
    elementProto.hidePopover = function (this: HTMLElement) {
      delete this.dataset.popoverOpen;
    };
  }

  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: { ready: Promise.resolve(), status: 'loaded', addEventListener() {}, removeEventListener() {} },
  });

  // jsdom has no 2D canvas (and logs "not implemented"): no context, like a browser without one.
  HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;
}
