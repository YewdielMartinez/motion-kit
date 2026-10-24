import { gsap, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';

export type StudioDockView = 'menu' | 'contact' | 'reel';
export interface StudioDockState { open: boolean; view: StudioDockView; page: number; }
export interface StudioDockOptions {
  /** Seconds. Reference sheet: 1.3 s, outBack(.52). */
  duration?: number;
  ease?: string;
  /** Move focus into a newly opened view. Defaults to true. */
  focusOnOpen?: boolean;
  /** Contain Tab within the open panel and its toggle. Defaults to true. */
  trapFocus?: boolean;
  onChange?: (state: StudioDockState) => void;
}
export interface StudioDockInstance extends Instance {
  open(view?: StudioDockView): void;
  close(): void;
  toggle(): void;
  selectPage(index: number): void;
  readonly state: StudioDockState;
}

let nextId = 0;
/** Panel distance from the dock's edge (bar + gap); --mk-studio-dock-offset overrides it. */
const PANEL_OFFSET = 76;
const VIEWPORT_GAP = 12;
const MIN_SPACE = 320;
const FOCUSABLE = 'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),video[controls],[tabindex]:not([tabindex="-1"])';

/** A contained studio sheet. Markup remains useful without JavaScript; fixed positioning is CSS opt-in. */
export function createStudioDock(root: HTMLElement | null, options: StudioDockOptions = {}): StudioDockInstance {
  const toggleButton = root?.querySelector<HTMLButtonElement>('[data-mk-studio-toggle]');
  const panel = root?.querySelector<HTMLElement>('[data-mk-studio-panel]');
  if (!root || !toggleButton || !panel) return inert({ open() {}, close() {}, toggle() {}, selectPage() {}, state: { open: false, view: 'menu' as const, page: 0 } });
  registerMotion();
  const scope = createScope();
  const context = gsap.context(() => {}, root);
  scope.add(() => context.revert());
  const views = [...panel.querySelectorAll<HTMLElement>('[data-mk-studio-view]')];
  const pages = [...panel.querySelectorAll<HTMLElement>('[data-mk-studio-page]')];
  const pageButtons = [...root.querySelectorAll<HTMLElement>('[data-mk-studio-page-to]')];
  const slide = root.querySelector<HTMLElement>('[data-mk-studio-slide]');
  const tracked = [root, panel, ...(slide ? [slide] : [])];
  tracked.forEach(el => { const style = el.getAttribute('style'); scope.add(() => style === null ? el.removeAttribute('style') : el.setAttribute('style', style)); });
  scope.attr(panel, 'id', panel.id || `mk-studio-panel-${++nextId}`);
  scope.attr(panel, 'role', panel.getAttribute('role') || 'dialog');
  scope.attr(panel, 'aria-label', panel.getAttribute('aria-label') || 'Studio navigation');
  scope.attr(panel, 'tabindex', '-1');
  scope.attr(toggleButton, 'aria-controls', panel.id);
  scope.attr(toggleButton, 'aria-expanded', 'false');
  scope.attr(panel, 'hidden', '');
  scope.attr(panel, 'aria-hidden', 'true');
  scope.attr(root, 'data-mk-ready', '');
  let state: StudioDockState = { open: false, view: 'menu', page: 0 };
  let previousFocus: HTMLElement | null = null;
  let animation: gsap.core.Tween | undefined;
  let slideStart: number | null = null;
  let slideDistance = 0;
  let slideMoved = false;
  let suppressSlideClick = false;

  // The sheet opens above the bar. Cap it to the room actually left in the viewport
  // (it scrolls inside) and open it below the bar when above is too tight.
  const place = (decide = false) => {
    const view = root.ownerDocument.defaultView;
    if (!state.open || !view) return;
    const rect = root.getBoundingClientRect();
    const offset = parseFloat(view.getComputedStyle(root).getPropertyValue('--mk-studio-dock-offset')) || PANEL_OFFSET;
    const above = rect.bottom - offset - VIEWPORT_GAP;
    const below = view.innerHeight - rect.top - offset - VIEWPORT_GAP;
    // The direction is chosen on open only, so scrolling never flips an open sheet.
    if (decide) scope.attr(root, 'data-mk-studio-below', above < Math.min(panel.scrollHeight || MIN_SPACE, MIN_SPACE) && below > above ? '' : null);
    const flip = root.hasAttribute('data-mk-studio-below');
    root.style.setProperty('--mk-studio-dock-space', `${Math.max(MIN_SPACE / 2, Math.floor(flip ? below : above))}px`);
  };
  const hidden = () => root.hasAttribute('data-mk-studio-below')
    ? { clipPath: 'inset(0% 0% 100% 0% round 18px)', y: -16, opacity: 0 }
    : { clipPath: 'inset(100% 0% 0% 0% round 18px)', y: 16, opacity: 0 };
  const notify = () => {
    const value = { ...state };
    options.onChange?.(value);
    root.dispatchEvent(new CustomEvent('mk:studio-dock', { bubbles: true, detail: value }));
  };
  const isTabbable = (el: HTMLElement) => el.tabIndex >= 0 && !el.closest('[hidden], [inert]') && el.getAttribute('aria-disabled') !== 'true';
  const visibleFocus = () => [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(isTabbable);
  const focusView = () => { if (options.focusOnOpen !== false) (visibleFocus()[0] ?? panel).focus({ preventScroll: true }); };
  const setView = (view: StudioDockView) => {
    state.view = views.length && !views.some(el => el.dataset.mkStudioView === view) ? 'menu' : view;
    views.forEach(el => scope.attr(el, 'hidden', el.dataset.mkStudioView === state.view ? null : ''));
    scope.attr(root, 'data-mk-studio-active', state.view);
    panel.querySelectorAll<HTMLVideoElement>('video').forEach(video => { if (state.view !== 'reel') video.pause(); });
  };
  const selectPage = (index: number, announce = true) => {
    if (scope.disposed || !pages.length || !Number.isFinite(index)) return;
    state.page = ((Math.round(index) % pages.length) + pages.length) % pages.length;
    pages.forEach((el, i) => scope.attr(el, 'hidden', i === state.page ? null : ''));
    pageButtons.forEach(el => scope.attr(el, 'aria-current', Number(el.dataset.mkStudioPageTo) === state.page ? 'true' : null));
    if (announce) notify();
  };
  const open = (view: StudioDockView = 'menu') => {
    if (scope.disposed) return;
    const wasOpen = state.open;
    if (wasOpen && state.view === view) return;
    if (!wasOpen) {
      const active = root.ownerDocument.activeElement;
      previousFocus = active instanceof HTMLElement && active !== root.ownerDocument.body && !panel.contains(active) ? active : toggleButton;
    }
    animation?.kill();
    state.open = true;
    scope.attr(panel, 'hidden', null);
    scope.attr(panel, 'inert', null);
    scope.attr(panel, 'aria-hidden', 'false');
    scope.attr(root, 'data-mk-studio-open', '');
    scope.attr(toggleButton, 'aria-expanded', 'true');
    setView(view);
    place(!wasOpen);
    if (!reduced()) context.add(() => {
      animation = gsap.fromTo(panel, hidden(), { clipPath: 'inset(0% 0% 0% 0% round 18px)', y: 0, opacity: 1, duration: Math.max(0, options.duration ?? 1.3), ease: options.ease ?? 'back.out(0.52)', overwrite: true });
    });
    else context.add(() => { gsap.set(panel, { clipPath: 'inset(0% round 18px)', y: 0, opacity: 1 }); });
    focusView();
    notify();
  };
  const close = (restoreFocus = true) => {
    if (scope.disposed || !state.open) return;
    animation?.kill();
    state.open = false;
    scope.attr(toggleButton, 'aria-expanded', 'false');
    scope.attr(root, 'data-mk-studio-open', null);
    // Stop focus immediately while the visual sheet collapses.
    scope.attr(panel, 'inert', '');
    scope.attr(panel, 'aria-hidden', 'true');
    if (reduced()) scope.attr(panel, 'hidden', '');
    else context.add(() => {
      animation = gsap.to(panel, { ...hidden(), duration: Math.max(0, options.duration ?? 1.3), ease: options.ease ?? 'back.out(0.52)', overwrite: true, onComplete: () => { if (!scope.disposed && !state.open) scope.attr(panel, 'hidden', ''); } });
    });
    panel.querySelectorAll<HTMLVideoElement>('video').forEach(video => video.pause());
    if (restoreFocus) (previousFocus?.isConnected ? previousFocus : toggleButton).focus({ preventScroll: true });
    notify();
  };
  scope.on(root, 'click', event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.closest('[data-mk-studio-toggle]') === toggleButton) state.open ? close() : open();
    else if (target.closest('[data-mk-studio-close]')) close();
    else if (target.closest('[data-mk-studio-slide]')) {
      if (suppressSlideClick) { event.preventDefault(); suppressSlideClick = false; }
      else open('contact');
    } else {
      const view = target.closest<HTMLElement>('[data-mk-studio-to]')?.dataset.mkStudioTo;
      if (view === 'menu' || view === 'contact' || view === 'reel') open(view);
      const page = target.closest<HTMLElement>('[data-mk-studio-page-to]');
      if (page) selectPage(Number(page.dataset.mkStudioPageTo));
    }
  });
  if (root.ownerDocument.defaultView) scope.on(root.ownerDocument.defaultView, 'resize', () => place());
  scope.on(root.ownerDocument, 'scroll', () => place(), { passive: true, capture: true });
  scope.on(root.ownerDocument, 'pointerdown', event => {
    if (state.open && event.target instanceof Node && !root.contains(event.target)) close(false);
  });
  scope.on(root.ownerDocument, 'keydown', event => {
    if (!state.open || event.defaultPrevented) return;
    if (event.key === 'Escape') { event.preventDefault(); close(); return; }
    if (!(event.target instanceof Node) || !root.contains(event.target)) return;
    if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && (event.target as Element).closest('[data-mk-studio-pages]')) {
      event.preventDefault(); selectPage(state.page + (event.key === 'ArrowRight' ? 1 : -1));
      pageButtons.find(el => Number(el.dataset.mkStudioPageTo) === state.page)?.focus();
    }
    if (event.key === 'Tab' && options.trapFocus !== false) {
      // querySelectorAll keeps the authored DOM order, including a toggle before OR after the panel.
      const elements = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(el => (el === toggleButton || panel.contains(el)) && isTabbable(el));
      if (!elements.length) { event.preventDefault(); panel.focus(); return; }
      const first = elements[0]!, last = elements.at(-1)!;
      if (event.shiftKey && (root.ownerDocument.activeElement === first || root.ownerDocument.activeElement === panel)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && root.ownerDocument.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  if (slide) {
    scope.on(slide, 'pointerdown', event => { if (event.button !== 0) return; slideStart = event.clientX; slideDistance = 0; slideMoved = false; });
    scope.on(root.ownerDocument, 'pointermove', event => {
      if (slideStart === null) return;
      const width = Math.max(0, (slide.parentElement?.clientWidth ?? 0) - slide.offsetWidth);
      slideMoved ||= Math.abs(event.clientX - slideStart) > 5;
      slideDistance = Math.max(0, Math.min(width, event.clientX - slideStart));
      if (!reduced()) slide.style.setProperty('--mk-studio-drag', `${slideDistance}px`);
    });
    const release = (cancel = false) => {
      if (slideStart === null) return;
      const width = Math.max(0, (slide.parentElement?.clientWidth ?? 0) - slide.offsetWidth);
      suppressSlideClick = slideMoved;
      slideStart = null;
      slide.style.removeProperty('--mk-studio-drag');
      if (!cancel && width > 0 && slideDistance / width >= .7) open('contact');
      scope.timeout(() => { suppressSlideClick = false; }, 150);
    };
    scope.on(root.ownerDocument, 'pointerup', () => release());
    scope.on(root.ownerDocument, 'pointercancel', () => release(true));
  }
  const clocks = [...root.querySelectorAll<HTMLElement>('[data-mk-studio-timezone]')];
  const clockOriginals = clocks.map(el => ({ el, text: el.textContent, style: el.getAttribute('style') }));
  const tick = () => clocks.forEach(el => {
    try { el.textContent = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', timeZone: el.dataset.mkStudioTimezone }).format(new Date()); } catch { /* Invalid caller time zone leaves the original label intact. */ }
  });
  if (clocks.length) { tick(); const timer = setInterval(tick, 60_000); scope.add(() => clearInterval(timer)); }
  scope.add(() => clockOriginals.forEach(({ el, text, style }) => { el.textContent = text; if (style === null) el.removeAttribute('style'); else el.setAttribute('style', style); }));
  setView('menu');
  selectPage(0, false);
  return { open, close, toggle: () => state.open ? close() : open(), selectPage, get state() { return { ...state }; }, destroy() { if (scope.disposed) return; const focused = root.contains(root.ownerDocument.activeElement); animation?.kill(); panel.querySelectorAll<HTMLVideoElement>('video').forEach(video => video.pause()); scope.dispose(); if (focused) toggleButton.focus({ preventScroll: true }); } };
}
