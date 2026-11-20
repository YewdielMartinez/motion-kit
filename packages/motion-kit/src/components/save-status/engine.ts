import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { fullTime, relativeTime, toTime, type TimeInput } from '../../core/relative-time';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { blurIn, press, ringPulse, rollDigits, shake } from '../../motion/micro';

/*
 * Save status: the autosave indicator of an editor or a form. A cloud icon and a
 * line of text say where the work stands:
 *   idle    nothing to say (the muted cloud)
 *   dirty   "Cambios sin guardar", a dot in the cloud
 *   saving  "Guardando…", the icon pulses (opacity .4 → 1 → .4, scale 1.1, 1 s loop)
 *           in the accent colour
 *   saved   "Guardado" and the relative time ("hace 5 s", ticking, its digits roll):
 *           the check draws itself and a ring swells (ringPulse)
 *   error   "No se pudo guardar", the pill shakes and a retry button blurs in
 * A change of state blur cross-fades the text (the old line fades out over the
 * new one) while the body glides to its new width, so nothing jumps; every
 * animation is interruptible. The root is a polite status; the time is hidden
 * from assistive tech (it would announce every second) and the full date sits in
 * the tooltip. track(promise) and the debounced schedule(fn) drive the states.
 * Reduced motion keeps every state and the clock, without movement.
 */

export type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';
export type SaveStatusSize = 'sm' | 'md' | 'lg';
export type SaveStatusVariant = 'pill' | 'plain';

/** The texts the indicator shows or announces. Spanish by default. */
export interface SaveStatusLabels {
  /** Idle line (default none: only the icon). */
  idle?: string;
  /** Default 'Cambios sin guardar'. */
  dirty?: string;
  /** Default 'Guardando…'. */
  saving?: string;
  /** Default 'Guardado'. */
  saved?: string;
  /** Default 'No se pudo guardar'. */
  error?: string;
  /** The retry button (default 'Reintentar'). */
  retry?: string;
  /** The time right after saving (default 'ahora'). */
  now?: string;
}

export interface SaveStatusDetail {
  /** When it was saved (saved only; default now). */
  at?: TimeInput;
  /** A reason for the tooltip (error). */
  message?: string;
}

export interface SaveStatusOptions {
  state?: SaveState;
  size?: SaveStatusSize;
  variant?: SaveStatusVariant;
  labels?: SaveStatusLabels;
  /** When it was last saved, for a `saved` start. */
  savedAt?: TimeInput;
  /** Show the relative time after "Guardado" (default true). */
  showTime?: boolean;
  /** Locale of the relative time (default 'es'). */
  locale?: string;
  /** ms "Guardando…" stays at least, so a fast save does not flash (default 400; 0 turns it off). */
  minSaving?: number;
  /** ms schedule() waits for the last change (default 800). */
  delay?: number;
  /** The retry button was pressed (before the `mk:retry` event). */
  onRetry?: () => void;
  onStateChange?: (state: SaveState, previous: SaveState) => void;
}

export interface SaveStatusInstance extends Instance {
  readonly state: SaveState;
  /** A schedule()d save is waiting for its delay. */
  readonly pending: boolean;
  /** Show a state by hand; `detail.at` sets the time of a `saved`. */
  setState(state: SaveState, detail?: SaveStatusDetail): void;
  /**
   * Walk saving → saved (or error) while `work` runs: a promise, or a function that returns one
   * (that one is what the retry button runs again). Resolves true when it succeeded; never rejects.
   */
  track(work: Promise<unknown> | (() => unknown)): Promise<boolean>;
  /** Mark the content dirty now and run `work` once `delay` ms pass without another call (debounce). */
  schedule(work: () => unknown, delay?: number): void;
  /** Run the scheduled save now; resolves true when there was nothing to run or it succeeded. */
  flush(): Promise<boolean>;
  /** Drop the scheduled save (the state stays as it is). */
  cancel(): void;
  setSize(size: SaveStatusSize): void;
  setVariant(variant: SaveStatusVariant): void;
  setLabels(labels: SaveStatusLabels): void;
  setShowTime(show: boolean): void;
  setLocale(locale: string): void;
  /** ms schedule() waits for the last change. */
  setDelay(ms: number): void;
  /** ms "Guardando…" stays at least. */
  setMinSaving(ms: number): void;
}

const STATES: readonly SaveState[] = ['idle', 'dirty', 'saving', 'saved', 'error'];
const asState = (value: unknown): SaveState => (STATES.includes(value as SaveState) ? (value as SaveState) : 'idle');
const asSize = (value: unknown): SaveStatusSize => (value === 'sm' || value === 'lg' ? value : 'md');
const asVariant = (value: unknown): SaveStatusVariant => (value === 'plain' ? 'plain' : 'pill');

const DEFAULTS = {
  idle: '',
  dirty: 'Cambios sin guardar',
  saving: 'Guardando…',
  saved: 'Guardado',
  error: 'No se pudo guardar',
  retry: 'Reintentar',
  now: 'ahora',
} satisfies Required<SaveStatusLabels>;

const ICON =
  '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false">' +
  '<path data-mk-save-cloud d="M7 18.5a4.5 4.5 0 0 1-.4-8.98A6 6 0 0 1 18 10.3a4.1 4.1 0 0 1-.5 8.2z"/>' +
  '<g data-mk-glyph="dirty"><circle cx="12" cy="14.3" r="1.7" fill="currentColor" stroke="none"/></g>' +
  '<g data-mk-glyph="saving"><path d="M12 17.2v-5.2M9.6 14.3 12 11.9l2.4 2.4"/></g>' +
  '<g data-mk-glyph="saved"><path data-mk-save-check pathLength="1" d="M9.2 14.3l2.1 2.1 3.8-4.2"/></g>' +
  '<g data-mk-glyph="error"><path d="M12 11.7v3.2M12 17v.1"/></g>' +
  '</svg>';

const part = (name: string, tag = 'span') => {
  const element = document.createElement(tag);
  element.setAttribute(`data-mk-save-${name}`, '');
  return element;
};

export function createSaveStatus(root: HTMLElement | null, options: SaveStatusOptions = {}): SaveStatusInstance {
  if (!root) {
    return inert({
      state: 'idle',
      pending: false,
      setState() {},
      track: async () => false,
      schedule() {},
      flush: async () => true,
      cancel() {},
      setSize() {},
      setVariant() {},
      setLabels() {},
      setShowTime() {},
      setLocale() {},
      setDelay() {},
      setMinSaving() {},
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
  let pulse: gsap.core.Timeline | null = null;
  let flow: gsap.core.Timeline | null = null;
  let tickTimer: ReturnType<typeof setTimeout> | undefined;
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  let holdTimer: ReturnType<typeof setTimeout> | undefined;

  // The effects write inline styles (outline ring, the width glide): the authored ones come back on destroy.
  scope.attr(root, 'style', root.getAttribute('style'));
  scope.attr(root, 'title', root.getAttribute('title'));

  // Parts: icon, then the body (label, time, retry) that glides between widths.
  const icon = part('icon');
  icon.setAttribute('aria-hidden', 'true');
  icon.innerHTML = ICON;
  const body = part('body');
  const label = part('label');
  const time = part('time');
  time.setAttribute('aria-hidden', 'true');
  time.hidden = true;
  const retry = part('retry', 'button') as HTMLButtonElement;
  retry.type = 'button';
  retry.hidden = true;
  body.append(label, time, retry);
  root.append(icon, body);
  scope.add(() => {
    icon.remove();
    body.remove();
  });
  const svg = icon.querySelector('svg')!;
  const check = icon.querySelector<SVGPathElement>('[data-mk-save-check]')!;

  let state: SaveState = 'idle';
  let size = asSize(options.size);
  let variant = asVariant(options.variant);
  let labels: Required<SaveStatusLabels> = { ...DEFAULTS, ...options.labels };
  let showTime = options.showTime !== false;
  let locale = options.locale ?? 'es';
  let savedAt: Date | null = null;
  let shownTime = '';
  let last: (() => unknown) | null = null;
  let token = 0;
  let savingSince = 0;
  let minSaving = Number.isFinite(options.minSaving) ? Math.max(0, options.minSaving!) : 400;
  let defaultDelay = Number.isFinite(options.delay) ? Math.max(0, options.delay!) : 800;

  scope.attr(root, 'role', root.getAttribute('role') ?? 'status');
  scope.attr(root, 'aria-live', 'polite');
  scope.attr(root, 'aria-atomic', 'true');
  scope.attr(root, 'data-mk-ready', '');
  scope.attr(root, 'data-size', size);
  scope.attr(root, 'data-variant', variant);

  scope.add(() => {
    clearTimeout(tickTimer);
    clearTimeout(saveTimer);
    clearTimeout(holdTimer);
    pulse?.kill();
    flow?.kill();
    for (const effect of effects) effect.kill();
    effects.clear();
  });

  // ---- text ---------------------------------------------------------------------------------------------

  const ago = (): string => {
    if (!savedAt) return '';
    const seconds = Math.max(0, Math.floor((Date.now() - savedAt.getTime()) / 1000));
    if (seconds < 5) return labels.now;
    if (seconds < 60) {
      try {
        return new Intl.RelativeTimeFormat(locale, { numeric: 'always', style: 'short' }).format(-seconds, 'second');
      } catch {
        return `hace ${seconds} s`;
      }
    }
    return relativeTime(savedAt, new Date(), locale);
  };

  const lineOf = (next: SaveState) => labels[next];
  const timeOf = (next: SaveState) => (next === 'saved' && showTime ? ago() : '');

  const clearGhosts = () => body.querySelectorAll('[data-mk-save-ghost]').forEach((ghost) => ghost.remove());

  /**
   * Write new content into the body and glide it to the width it has now. `ghost` also fades the old
   * content out over the new one (the blur cross-fade). Interruptible: an interrupted glide leaves its
   * inline width where it got to, so the next one starts from there.
   */
  const resize = (change: () => void, animate: boolean, ghost = false, after?: () => void) => {
    flow?.kill();
    flow = null;
    clearGhosts();
    for (const element of [label, time]) if (element.style.length) gsap.set(element, { clearProps: 'opacity,filter' });
    const from = body.offsetWidth;
    if (body.style.width) gsap.set(body, { clearProps: 'width' });
    const moving = animate && !reduced();
    let old: HTMLElement | null = null;
    if (moving && ghost) {
      old = body.cloneNode(true) as HTMLElement;
      old.removeAttribute('style');
      old.removeAttribute('data-mk-save-body');
      old.setAttribute('data-mk-save-ghost', '');
      old.setAttribute('aria-hidden', 'true');
      old.querySelectorAll('button').forEach((button) => button.remove());
    }
    change();
    if (!moving) return;
    const to = body.offsetWidth;
    const timeline = gsap.timeline({
      onComplete: () => {
        if (body.style.width) gsap.set(body, { clearProps: 'width' });
        clearGhosts();
      },
    });
    if (from !== to) timeline.fromTo(body, { width: from }, { width: to, duration: 0.4, ease: EASE.sheet }, 0);
    if (old) {
      body.append(old);
      timeline.fromTo(old, { opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(6px)', duration: 0.2, ease: 'power1.in' }, 0);
      timeline.fromTo([label, time], { opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0px)', duration: 0.3, ease: 'power2.out', clearProps: 'opacity,filter' }, 0.05);
    }
    after?.();
    flow = timeline;
  };

  /** Finish a roll of the digits that is still running, so its end cannot overwrite what comes next. */
  const settleTime = () => void rollDigits(time, shownTime);

  const writeContent = (next: SaveState) => {
    settleTime();
    const text = lineOf(next);
    label.textContent = text;
    label.hidden = !text;
    shownTime = timeOf(next);
    time.textContent = shownTime;
    time.hidden = !shownTime;
    body.toggleAttribute('data-mk-empty', !text && next !== 'error');
    retry.textContent = labels.retry;
    retry.hidden = next !== 'error';
  };

  /** `entering`: the state just began (the retry button blurs in); otherwise only the texts changed. */
  const renderBody = (next: SaveState, animate: boolean, entering = false) =>
    resize(
      () => writeContent(next),
      animate,
      true,
      next === 'error' && entering ? () => keep(blurIn(retry, { from: 'soft', duration: 0.35 })) : undefined,
    );

  // The tooltip: the exact date of the save, or the reason of the failure.
  let reason = '';
  const renderTitle = () => {
    const title = state === 'error' ? reason : state === 'saved' && savedAt ? fullTime(savedAt, locale) : '';
    if (title) root.setAttribute('title', title);
    else root.removeAttribute('title');
  };

  // ---- the clock of "hace 5 s" ---------------------------------------------------------------------------

  const tick = () => {
    clearTimeout(tickTimer);
    if (state !== 'saved' || !showTime || !savedAt || scope.disposed) return;
    const next = ago();
    if (next !== shownTime) {
      settleTime();
      const previous = shownTime;
      shownTime = next;
      resize(
        () => {
          time.hidden = !next;
          // rollDigits writes plain text at the end; it rolls only the characters that changed.
          if (!rollDigits(time, next, 1, 0.4)) time.textContent = next;
        },
        previous !== '',
      );
    }
    const young = Date.now() - savedAt.getTime() < 60_000;
    tickTimer = setTimeout(tick, young ? 1000 : 15_000);
  };

  // ---- motion of each state ------------------------------------------------------------------------------

  const stopPulse = () => {
    if (!pulse) return;
    pulse.kill();
    pulse = null;
    if (svg.style.length) gsap.set(svg, { clearProps: 'opacity,scale,transform' });
  };

  const playState = (next: SaveState, previous: SaveState) => {
    if (previous === 'saving' && next !== 'saving') stopPulse();
    if (reduced()) return;
    if (next === 'saving' && !pulse) {
      // Melonmind's loading icon: opacity .4 → 1 → .4 with a 1.1 scale, 1 s, forever.
      pulse = gsap
        .timeline({ repeat: -1, defaults: { ease: 'sine.inOut', duration: 0.5 } })
        .fromTo(svg, { opacity: 0.4, scale: 1 }, { opacity: 1, scale: 1.1 })
        .to(svg, { opacity: 0.4, scale: 1 });
    }
    if (next === 'saved') {
      keep(gsap.fromTo(icon, { scale: 0.6 }, { scale: 1, duration: 0.5, ease: EASE.pop, clearProps: 'scale,transform' }));
      keep(gsap.fromTo(check, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.45, delay: 0.1, ease: EASE.wipe, clearProps: 'strokeDasharray,strokeDashoffset' }));
      keep(ringPulse(root, 'var(--mk-save-status-ring, color-mix(in srgb, var(--mk-save-status-saved-color, #1f9d5b) 40%, transparent))'));
    }
    if (next === 'error') keep(shake(root));
  };

  // ---- state ---------------------------------------------------------------------------------------------

  const go = (next: SaveState, detail: SaveStatusDetail = {}, animate = true) => {
    const previous = state;
    const changed = next !== previous;
    if (next === 'saved') savedAt = toTime(detail.at ?? Date.now()) ?? new Date();
    reason = detail.message ?? '';
    const retime = next === 'saved' && !changed;
    if (!changed && !retime && !detail.message) return;
    state = next;
    scope.attr(root, 'data-mk-state', next);
    if (changed) renderBody(next, animate, true);
    else if (retime) tick();
    renderTitle();
    clearTimeout(tickTimer);
    if (next === 'saved') tickTimer = setTimeout(tick, 1000);
    if (changed) {
      playState(next, previous);
      options.onStateChange?.(next, previous);
      root.dispatchEvent(new CustomEvent('mk:state-change', { bubbles: true, detail: { state: next, previous } }));
    }
  };

  // ---- saving: track, schedule, retry --------------------------------------------------------------------

  const run = (work: Promise<unknown> | (() => unknown)): Promise<boolean> => {
    const mine = ++token;
    clearTimeout(holdTimer);
    savingSince = Date.now();
    if (typeof work === 'function') last = work;
    go('saving');
    const finish = (ok: boolean, message?: string) => {
      if (scope.disposed || mine !== token) return;
      // Something changed while it saved: the content is dirty again and the next save will cover it.
      if (saveTimer !== undefined) return;
      const settle = () => {
        if (scope.disposed || mine !== token || saveTimer !== undefined) return;
        if (ok) go('saved', { at: Date.now() });
        else go('error', { message });
      };
      const wait = minSaving - (Date.now() - savingSince);
      if (wait > 0) holdTimer = setTimeout(settle, wait);
      else settle();
    };
    let outcome: Promise<unknown>;
    try {
      outcome = Promise.resolve(typeof work === 'function' ? work() : work);
    } catch (error) {
      outcome = Promise.reject(error);
    }
    return outcome.then(
      () => {
        finish(true);
        return true;
      },
      (error: unknown) => {
        finish(false, error instanceof Error ? error.message : undefined);
        return false;
      },
    );
  };

  const flushNow = (): Promise<boolean> => {
    if (saveTimer === undefined) return Promise.resolve(true);
    clearTimeout(saveTimer);
    saveTimer = undefined;
    return run(last ?? (() => undefined));
  };

  scope.on(retry, 'click', () => {
    keep(press(retry));
    options.onRetry?.();
    const event = new CustomEvent('mk:retry', { bubbles: true, cancelable: true });
    root.dispatchEvent(event);
    if (!event.defaultPrevented && last) void run(last);
  });

  // ---- start ---------------------------------------------------------------------------------------------

  const start = asState(options.state);
  if (start === 'saved') savedAt = toTime(options.savedAt ?? Date.now()) ?? new Date();
  state = start;
  scope.attr(root, 'data-mk-state', start);
  writeContent(start);
  renderTitle();
  if (start === 'saving') playState('saving', 'idle');
  if (start === 'saved') tickTimer = setTimeout(tick, 1000);

  return {
    get state() {
      return state;
    },
    get pending() {
      return saveTimer !== undefined;
    },
    setState(next, detail) {
      if (scope.disposed) return;
      // A hand-set state ends any save that was waiting to report.
      ++token;
      clearTimeout(holdTimer);
      go(asState(next), detail);
    },
    track(work) {
      if (scope.disposed) return Promise.resolve(false);
      return run(work);
    },
    schedule(work, delay) {
      if (scope.disposed) return;
      last = work;
      clearTimeout(saveTimer);
      go('dirty');
      saveTimer = setTimeout(() => {
        saveTimer = undefined;
        void run(work);
      }, delay ?? defaultDelay);
    },
    flush: flushNow,
    cancel() {
      clearTimeout(saveTimer);
      saveTimer = undefined;
    },
    setSize(next) {
      if (scope.disposed) return;
      size = asSize(next);
      scope.attr(root, 'data-size', size);
    },
    setVariant(next) {
      if (scope.disposed) return;
      variant = asVariant(next);
      scope.attr(root, 'data-variant', variant);
    },
    setLabels(next) {
      if (scope.disposed) return;
      labels = { ...DEFAULTS, ...next };
      renderBody(state, true);
    },
    setShowTime(show) {
      if (scope.disposed) return;
      showTime = show !== false;
      renderBody(state, true);
      tick();
    },
    setLocale(next) {
      if (scope.disposed) return;
      locale = next || 'es';
      tick();
      renderTitle();
    },
    setDelay(ms) {
      defaultDelay = Number.isFinite(ms) ? Math.max(0, ms) : 800;
    },
    setMinSaving(ms) {
      minSaving = Number.isFinite(ms) ? Math.max(0, ms) : 400;
    },
    destroy: () => scope.dispose(),
  };
}
