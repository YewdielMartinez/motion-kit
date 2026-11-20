import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { blurIn } from '../../motion/micro';
import { createEmptyState, type EmptyAction, type EmptyIllustration, type EmptyStateInstance } from '../empty-state/engine';
import { createSkeleton, type SkeletonAnimation, type SkeletonInstance, type SkeletonShape } from '../skeleton/engine';

/*
 * Async state: one wrapper for the four states of anything that loads. `loading` (the kit's skeleton, or your
 * own slot), `error` (message and a retry button), `empty` (the kit's empty-state) and `ready` (the content).
 * Changing state cross-fades the panels in 300 ms with blur (Melonmind's asyncstate-fade: the old one fades
 * out over the new one) while the wrapper's height glides to the height of the new panel, so nothing jumps.
 * Everything is interruptible: a change in the middle of a transition starts from what is on screen. The
 * root is aria-busy while loading and a polite status says what happened. Reduced motion keeps every state,
 * swapped at once. run(promise, { isEmpty }) walks loading → ready | empty | error by itself.
 *
 * Panels: direct children with `slot="loading|error|empty|ready"` or `data-mk-state` / `data-mk-panel`; the
 * children without one are the content. A state without a panel gets the kit's own (built when first shown).
 */

export type AsyncStateName = 'loading' | 'error' | 'empty' | 'ready';
export type AsyncStateVariant = 'plain' | 'card';

const NAMES: readonly AsyncStateName[] = ['loading', 'error', 'empty', 'ready'];
const asName = (value: unknown): AsyncStateName => (NAMES.includes(value as AsyncStateName) ? (value as AsyncStateName) : 'ready');
const asVariant = (value: unknown): AsyncStateVariant => (value === 'card' ? 'card' : 'plain');

/** The texts of the built-in panels and the announcements. Spanish by default. */
export interface AsyncStateLabels {
  /** Announced while loading (default 'Cargando…'). */
  loading?: string;
  /** Title of the built-in error (default 'No pudimos cargar esto'). */
  errorTitle?: string;
  /** Help line of the built-in error (default 'Revisa tu conexión e inténtalo otra vez.'). */
  errorDescription?: string;
  /** The retry button (default 'Reintentar'). */
  retry?: string;
  /** Title of the built-in empty state (default 'No hay nada por aquí'). */
  emptyTitle?: string;
  /** Help line of the built-in empty state (default none). */
  emptyDescription?: string;
  /** Announced when the content shows (default none). */
  ready?: string;
}

/** What the built-in error and empty panels show for one change of state (it replaces the labels until the next one). */
export interface AsyncStateDetail {
  title?: string;
  description?: string;
  illustration?: EmptyIllustration;
  actions?: EmptyAction[];
}

export interface AsyncStateOptions {
  state?: AsyncStateName;
  /** Built-in loading: the skeleton's shape (default 'text'), its lines (3) and its animation ('pulse'). */
  skeleton?: SkeletonShape;
  lines?: number;
  animation?: SkeletonAnimation;
  /** Illustration of the built-in empty state (default 'inbox'). */
  illustration?: EmptyIllustration;
  labels?: AsyncStateLabels;
  /** 'plain' (default) adds no surface; 'card' puts the states on a tonal card. */
  variant?: AsyncStateVariant;
  /** Seconds of the cross-fade (default .3); the height glides in a third more. */
  duration?: number;
  /** Blur of the cross-fade in px (default 8). */
  blur?: number;
  /** ms that run() keeps the loading at least, so a fast answer does not flash (default 0). */
  minLoading?: number;
  /** The retry button was pressed (before the `mk:retry` event). */
  onRetry?: () => void;
  /** An action of the built-in empty state was pressed. */
  onAction?: (id: string, event: MouseEvent) => void;
  onStateChange?: (state: AsyncStateName, previous: AsyncStateName) => void;
}

export interface AsyncRunOptions<T> {
  /** Is this result "nothing"? Default: an empty array, null or undefined. */
  isEmpty?: (value: T) => boolean;
  /** Called with the value just before the content shows: write the data here so the height glides to it. */
  render?: (value: T) => void;
  /** Overrides `minLoading` for this run. */
  minLoading?: number;
  /** Detail for the built-in error when it fails. */
  errorDetail?: (error: unknown) => AsyncStateDetail | undefined;
  /** Detail for the built-in empty state when the result is empty (an action to load again, a title with the search…). */
  emptyDetail?: (value: T) => AsyncStateDetail | undefined;
}

export interface AsyncRunResult<T> {
  ok: boolean;
  value?: T;
  error?: unknown;
  /** The state it ended in; the one that is showing now when a newer change replaced this run. */
  state: AsyncStateName;
}

export interface AsyncStateInstance extends Instance {
  readonly state: AsyncStateName;
  setState(state: AsyncStateName, detail?: AsyncStateDetail): void;
  /**
   * loading → ready | empty | error while `work` runs: a promise, or a function that returns one (that one is
   * what the retry button runs again). Never rejects: a failure ends in `error` and `ok` is false.
   */
  run<T>(work: Promise<T> | (() => Promise<T> | T), options?: AsyncRunOptions<T>): Promise<AsyncRunResult<T>>;
  setLabels(labels: AsyncStateLabels): void;
  setVariant(variant: AsyncStateVariant): void;
  setDuration(seconds: number): void;
  setMinLoading(ms: number): void;
  setBlur(px: number): void;
}

const DEFAULTS = {
  loading: 'Cargando…',
  errorTitle: 'No pudimos cargar esto',
  errorDescription: 'Revisa tu conexión e inténtalo otra vez.',
  retry: 'Reintentar',
  emptyTitle: 'No hay nada por aquí',
  emptyDescription: '',
  ready: '',
} satisfies Required<AsyncStateLabels>;

const defaultEmpty = (value: unknown) => (Array.isArray(value) ? value.length === 0 : value === null || value === undefined);

export function createAsyncState(root: HTMLElement | null, options: AsyncStateOptions = {}): AsyncStateInstance {
  if (!root) {
    return inert({
      state: 'ready',
      setState() {},
      run: async () => ({ ok: false, state: 'ready' }),
      setLabels() {},
      setVariant() {},
      setDuration() {},
      setMinLoading() {},
      setBlur() {},
    });
  }
  registerMotion();
  const scope = createScope();
  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    // Finished ones leave as new ones arrive: the animation's own onComplete stays untouched.
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };
  let flow: gsap.core.Timeline | null = null;
  let holdTimer: ReturnType<typeof setTimeout> | undefined;
  let release: (() => void) | undefined;
  const nested: Instance[] = [];
  const made: HTMLElement[] = [];

  let labels: Required<AsyncStateLabels> = { ...DEFAULTS, ...options.labels };
  let duration = Number.isFinite(options.duration) ? Math.max(0, options.duration!) : 0.3;
  let minLoading = Number.isFinite(options.minLoading) ? Math.max(0, options.minLoading!) : 0;
  let blur = Number.isFinite(options.blur) ? Math.max(0, options.blur!) : 8;
  let variant = asVariant(options.variant);
  let state: AsyncStateName = asName(options.state);
  let token = 0;
  let last: (() => unknown) | null = null;
  // What the built-in panels show: the labels, or the detail of the last change into that state.
  const details: Partial<Record<'error' | 'empty', AsyncStateDetail>> = {};

  scope.attr(root, 'style', root.getAttribute('style'));
  scope.attr(root, 'data-mk-ready', '');
  scope.attr(root, 'data-variant', variant);

  scope.add(() => {
    root.removeAttribute('data-mk-moving');clearTimeout(holdTimer);
    release?.();
    flow?.kill();
    for (const effect of effects) effect.kill();
    effects.clear();
    for (const instance of nested) instance.destroy();
    for (const node of made) node.remove();
  });

  // ---- the panels ------------------------------------------------------------------------------------------

  const slotOf = (element: Element): AsyncStateName | null => {
    const named = element.getAttribute('slot') ?? element.getAttribute('data-mk-state') ?? element.getAttribute('data-mk-panel');
    return named && NAMES.includes(named as AsyncStateName) ? (named as AsyncStateName) : null;
  };
  const panels: Partial<Record<AsyncStateName, HTMLElement>> = {};
  const authored = [...root.children].filter((child): child is HTMLElement => child instanceof HTMLElement);
  for (const child of authored) {
    const name = slotOf(child);
    if (!name || panels[name]) continue;
    panels[name] = child;
    scope.attr(child, 'data-mk-panel', name);
    // The transitions write inline styles (and the engine hides panels): the authored ones come back.
    scope.attr(child, 'style', child.getAttribute('style'));
    scope.attr(child, 'hidden', child.hasAttribute('hidden') ? '' : null);
  }
  // The children without a slot are the content: gathered in one panel, put back where they were on destroy.
  const loose = authored.filter((child) => !Object.values(panels).includes(child));
  if (!panels.ready && loose.length) {
    const wrap = document.createElement('div');
    wrap.dataset.mkPanel = 'ready';
    root.insertBefore(wrap, loose[0]!);
    wrap.append(...loose);
    panels.ready = wrap;
    scope.add(() => wrap.replaceWith(...wrap.childNodes));
  }

  const status = document.createElement('span');
  status.className = 'mk-sr-only';
  status.dataset.mkAsyncStatus = '';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  root.append(status);
  made.push(status);

  /** Texts of a built-in panel for its state. */
  const contentOf = (name: 'error' | 'empty') => {
    const detail = details[name];
    return name === 'error'
      ? { title: detail?.title ?? labels.errorTitle, description: detail?.description ?? labels.errorDescription, illustration: 'error' as const, actions: detail?.actions ?? [{ id: 'retry', label: labels.retry }] }
      : { title: detail?.title ?? labels.emptyTitle, description: detail?.description ?? labels.emptyDescription, illustration: detail?.illustration ?? options.illustration ?? 'inbox', actions: detail?.actions ?? [] };
  };
  const built: Partial<Record<AsyncStateName, EmptyStateInstance | SkeletonInstance>> = {};

  const retryNow = () => {
    options.onRetry?.();
    const event = new CustomEvent('mk:retry', { bubbles: true, cancelable: true });
    root.dispatchEvent(event);
    if (!event.defaultPrevented && last) void run(last);
  };

  /** The panel of a state, built from the kit's skeleton / empty-state the first time it is needed. */
  const panelOf = (name: AsyncStateName): HTMLElement | undefined => {
    if (panels[name] || name === 'ready') return panels[name];
    const panel = document.createElement('div');
    panel.dataset.mkPanel = name;
    panel.dataset.mkBuilt = '';
    panel.hidden = true;
    root.insertBefore(panel, status);
    made.push(panel);
    panels[name] = panel;
    if (name === 'loading') {
      panel.className = 'mk-skeleton';
      built.loading = createSkeleton(panel, { loading: true, shape: options.skeleton ?? 'text', lines: options.lines, animation: options.animation, label: labels.loading });
      nested.push(built.loading);
    } else {
      panel.className = 'mk-empty-state';
      // The empty-state is not a live region here: the wrapper's status says it once.
      panel.setAttribute('role', 'none');
      const content = contentOf(name);
      const empty = createEmptyState(panel, {
        ...content,
        onAction: (id, event) => {
          if (id === 'retry' && name === 'error') return retryNow();
          options.onAction?.(id, event);
          root.dispatchEvent(new CustomEvent('mk:action', { bubbles: true, detail: { id } }));
        },
      });
      built[name] = empty;
      nested.push(empty);
    }
    return panel;
  };

  // A retry button of an authored error slot.
  scope.on(root, 'click', (event) => {
    const target = (event.target as Element | null)?.closest<HTMLElement>('[data-mk-retry]');
    if (target && root.contains(target)) retryNow();
  });

  const announce = (name: AsyncStateName) => {
    status.textContent = name === 'loading' ? labels.loading : name === 'error' ? (details.error?.title ?? labels.errorTitle) : name === 'empty' ? (details.empty?.title ?? labels.emptyTitle) : labels.ready;
  };

  // ---- the transition --------------------------------------------------------------------------------------

  /** Drop the inline styles a transition left. Only when there are some: GSAP measures a hidden element by moving it in the DOM. */
  const clearStyles = (element: HTMLElement, props: string) => {
    if (element.style.length) gsap.set(element, { clearProps: props });
  };

  const settle = (panel: HTMLElement | undefined, visible: boolean) => {
    if (!panel) return;
    gsap.killTweensOf(panel);
    clearStyles(panel, 'opacity,filter,transform,scale');
    scope.attr(panel, 'data-mk-leaving', null);
    scope.attr(panel, 'inert', null);
    scope.attr(panel, 'hidden', visible ? null : '');
  };

  const finish = () => {
    flow = null;
    root.removeAttribute('data-mk-moving');
    if (root.style.height) gsap.set(root, { clearProps: 'height' });
    for (const name of NAMES) if (name !== state) settle(panels[name], false);
    settle(panels[state], true);
  };

  const show = (next: AsyncStateName, previous: AsyncStateName, animate: boolean) => {
    const incoming = panelOf(next);
    const outgoing = panels[previous];
    // A change in the middle of a transition: only the panel that was arriving is still worth fading out.
    flow?.kill();
    flow = null;
    // The tweens of the transition that was running (a panel still fading in) must not fight the new ones.
    for (const name of NAMES) if (panels[name]) gsap.killTweensOf(panels[name]);
    const startHeight = root.offsetHeight;
    for (const name of NAMES) if (panels[name] && panels[name] !== incoming && panels[name] !== outgoing) settle(panels[name], false);
    // A wrapper that is not on screen (display none, an inactive doc tab) has nothing to animate.
    const rendered = typeof root.checkVisibility === 'function' ? root.checkVisibility({ visibilityProperty: true }) : true;
    if (!animate || reduced() || !rendered || !outgoing || outgoing === incoming) {
      state = next;
      return finish();
    }

    const style = getComputedStyle(root);
    const chrome = style.boxSizing === 'border-box' ? ['paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth'].reduce((sum, key) => sum + (parseFloat(style[key as 'paddingTop']) || 0), 0) : 0;
    if (incoming) {
      clearStyles(incoming, 'opacity,filter,transform,scale');
      scope.attr(incoming, 'hidden', null);
      scope.attr(incoming, 'data-mk-leaving', null);
    }
    // The old panel leaves the flow, so the wrapper is as tall as the new one and the glide has a target.
    scope.attr(outgoing, 'data-mk-leaving', '');
    scope.attr(outgoing, 'inert', '');
    root.setAttribute('data-mk-moving', '');
    gsap.set(root, { height: startHeight });

    const glide = { p: 0 };
    flow = gsap
      .timeline({ onComplete: finish })
      .to(outgoing, { opacity: 0, filter: `blur(${blur}px)`, duration, ease: 'power1.in' }, 0)
      .to(
        glide,
        {
          p: 1,
          duration: duration * (4 / 3),
          ease: EASE.sheet,
          // The target is read every frame: the new content may still be rendering (React commits after run() returns).
          onUpdate: () => {
            const target = (incoming?.offsetHeight ?? 0) + chrome;
            root.style.height = `${startHeight + (target - startHeight) * glide.p}px`;
          },
        },
        0,
      );
    if (incoming) keep(blurIn(incoming, { from: 'soft', duration, stagger: 0 }));
    keep(flow);
  };

  const refreshBuilt = (name: 'error' | 'empty') => {
    const instance = built[name] as EmptyStateInstance | undefined;
    instance?.update(contentOf(name));
  };

  const go = (next: AsyncStateName, detail?: AsyncStateDetail, animate = true) => {
    const previous = state;
    // Entering error or empty shows its detail (or the labels); a detail for the state already showing replaces it.
    if ((next === 'error' || next === 'empty') && (detail || next !== previous)) {
      details[next] = detail;
      refreshBuilt(next);
    }
    announce(next);
    if (next === previous) return;
    state = next;
    scope.attr(root, 'data-mk-async', next);
    scope.attr(root, 'aria-busy', next === 'loading' ? 'true' : null);
    show(next, previous, animate);
    options.onStateChange?.(next, previous);
    root.dispatchEvent(new CustomEvent('mk:state-change', { bubbles: true, detail: { state: next, previous } }));
  };

  // ---- run -------------------------------------------------------------------------------------------------

  const run = async <T,>(work: Promise<T> | (() => Promise<T> | T), runOptions: AsyncRunOptions<T> = {}): Promise<AsyncRunResult<T>> => {
    const mine = ++token;
    clearTimeout(holdTimer);
    release?.();
    if (typeof work === 'function') last = work;
    const started = Date.now();
    go('loading');
    let value: T | undefined;
    let error: unknown;
    let ok = true;
    try {
      value = await (typeof work === 'function' ? work() : work);
    } catch (reason) {
      ok = false;
      error = reason;
    }
    if (scope.disposed || mine !== token) return { ok, value, error, state };
    const wait = (runOptions.minLoading ?? minLoading) - (Date.now() - started);
    if (wait > 0) {
      await new Promise<void>((resolve) => {
        release = resolve;
        holdTimer = setTimeout(resolve, wait);
      });
      release = undefined;
      if (scope.disposed || mine !== token) return { ok, value, error, state };
    }
    if (!ok) {
      go('error', runOptions.errorDetail?.(error) ?? {});
      return { ok, error, state };
    }
    runOptions.render?.(value as T);
    const nothing = (runOptions.isEmpty ?? defaultEmpty)(value as T);
    go(nothing ? 'empty' : 'ready', nothing ? (runOptions.emptyDetail?.(value as T) ?? {}) : undefined);
    return { ok, value, state };
  };

  // ---- start -----------------------------------------------------------------------------------------------

  scope.attr(root, 'data-mk-async', state);
  scope.attr(root, 'aria-busy', state === 'loading' ? 'true' : null);
  panelOf(state);
  for (const name of NAMES) settle(panels[name], name === state);
  announce(state);
  // Nothing is announced for the starting state: the page just rendered it.
  status.textContent = '';

  return {
    get state() {
      return state;
    },
    setState(next, detail) {
      if (scope.disposed) return;
      // A hand-set state ends any run that was waiting to report.
      ++token;
      clearTimeout(holdTimer);
      release?.();
      go(asName(next), detail);
    },
    run,
    setLabels(next) {
      if (scope.disposed) return;
      labels = { ...DEFAULTS, ...next };
      const skeletonStatus = built.loading ? panels.loading?.querySelector('[data-mk-skeleton-status]') : null;
      if (skeletonStatus) skeletonStatus.textContent = state === 'loading' ? labels.loading : '';
      refreshBuilt('error');
      refreshBuilt('empty');
      announce(state);
    },
    setVariant(next) {
      if (scope.disposed) return;
      variant = asVariant(next);
      scope.attr(root, 'data-variant', variant);
    },
    setDuration(seconds) {
      duration = Number.isFinite(seconds) ? Math.max(0, seconds) : 0.3;
    },
    setMinLoading(ms) {
      minLoading = Number.isFinite(ms) ? Math.max(0, ms) : 0;
    },
    setBlur(px) {
      blur = Number.isFinite(px) ? Math.max(0, px) : 8;
    },
    destroy: () => scope.dispose(),
  };
}
