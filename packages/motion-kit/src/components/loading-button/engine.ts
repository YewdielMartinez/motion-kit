import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { press, shake } from '../../motion/micro';

/*
 * Loading button: a button that shows its work. Pressed (or run()), it gives
 * Melon Mind's press, its label blurs out and a spinner draws in while the
 * button glides to its new width (.4 s, swing); success turns it to the
 * success colour with a check that draws itself (.35 s) and pops; error turns
 * it to the error colour, shakes it and draws a cross; after `resetAfter` it
 * glides back to its label. `compact` (default) shows only the icon while
 * working; otherwise the state's text sits beside it. While loading it stays
 * focusable but inert (aria-disabled, aria-busy) and a polite status beside it
 * says what happened. data-mk-state carries the state for CSS.
 */

export type LoadingState = 'idle' | 'loading' | 'success' | 'error';

export interface LoadingButtonOptions {
  /** Runs on click; its promise drives the states (resolve → success, reject → error). */
  action?: () => unknown;
  /** Texts for the states (announced; shown beside the icon when not compact). */
  labels?: { loading?: string; success?: string; error?: string };
  /** Icon only while working (default true). */
  compact?: boolean;
  /** ms in success or error before going back to the label (default 1800; 0 stays). */
  resetAfter?: number;
  onStateChange?: (state: LoadingState) => void;
}

export interface LoadingButtonInstance extends Instance {
  setState(state: LoadingState): void;
  /** Runs `action` (or the option) and walks the states; resolves true on success. */
  run(action?: () => unknown): Promise<boolean>;
  readonly state: LoadingState;
}

const LABELS = { loading: 'Cargando…', success: 'Listo', error: 'Error' };
const SVG = 'http://www.w3.org/2000/svg';
const ICONS: Record<Exclude<LoadingState, 'idle'>, string> = {
  loading: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="40 14" data-mk-loading-spinner/>',
  success: '<path d="M6 12.5l4 4L18 8" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" data-mk-loading-draw/>',
  error: '<path d="M7.5 7.5l9 9M16.5 7.5l-9 9" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" data-mk-loading-draw/>',
};

export function createLoadingButton(root: HTMLElement | null, options: LoadingButtonOptions = {}): LoadingButtonInstance {
  const button = root ? (root.matches('button') ? root : root.querySelector<HTMLElement>('button')) : null;
  if (!root || !button) return inert({ setState() {}, run: async () => false, state: 'idle' });
  registerMotion();
  const scope = createScope();
  const labels = { ...LABELS, ...options.labels };
  const compact = options.compact !== false;
  const resetAfter = Number.isFinite(options.resetAfter) ? Math.max(0, options.resetAfter!) : 1800;
  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    // Finished ones leave as new ones arrive: the animation's own onComplete stays untouched.
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };
  scope.add(() => {
    for (const effect of effects) effect.kill();
    effects.clear();
  });

  // The authored content becomes the label (an authored [data-mk-loading-label] is used as it is: React owns its
  // children); the icon and the state's text sit beside it.
  const authored = button.querySelector<HTMLElement>(':scope > [data-mk-loading-label]');
  const label = authored ?? document.createElement('span');
  label.dataset.mkLoadingLabel = '';
  const original = authored ? [] : [...button.childNodes];
  label.append(...original);
  const icon = document.createElement('span');
  icon.dataset.mkLoadingIcon = '';
  icon.setAttribute('aria-hidden', 'true');
  icon.hidden = true;
  const text = document.createElement('span');
  text.dataset.mkLoadingText = '';
  text.setAttribute('aria-hidden', 'true');
  text.hidden = true;
  if (authored) button.prepend(icon, text);
  else button.append(icon, text, label);
  const status = document.createElement('span');
  status.className = 'mk-sr-only';
  status.dataset.mkLoadingStatus = '';
  status.setAttribute('role', 'status');
  button.after(status);
  scope.add(() => {
    gsap.killTweensOf([button, label, icon, text]);
    status.remove();
    icon.remove();
    text.remove();
    if (authored) {
      label.hidden = false;
      return;
    }
    label.remove();
    button.append(...original);
  });
  scope.attr(button, 'style', button.getAttribute('style'));
  scope.attr(button, 'data-mk-state', 'idle');
  scope.attr(button, 'aria-busy', null);
  scope.attr(button, 'aria-disabled', button.getAttribute('aria-disabled'));
  scope.attr(root, 'data-mk-ready', '');

  let state: LoadingState = 'idle';
  let timer: ReturnType<typeof setTimeout> | undefined;
  scope.add(() => clearTimeout(timer));

  const drawIcon = (next: Exclude<LoadingState, 'idle'>) => {
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '20');
    svg.setAttribute('height', '20');
    svg.innerHTML = ICONS[next];
    icon.replaceChildren(svg);
    if (reduced()) return;
    keep(gsap.fromTo(icon, { scale: 0.6, opacity: 0, filter: 'blur(4px)' }, { scale: 1, opacity: 1, filter: 'blur(0px)', duration: 0.3, ease: EASE.pop, clearProps: 'scale,opacity,filter,transform' }));
    const path = svg.querySelector<SVGGeometryElement>('[data-mk-loading-draw]');
    if (path) {
      const length = typeof path.getTotalLength === 'function' ? path.getTotalLength() || 20 : 20;
      keep(gsap.fromTo(path, { strokeDasharray: length, strokeDashoffset: length }, { strokeDashoffset: 0, duration: 0.35, delay: 0.05, ease: EASE.wipe }));
    }
  };

  const setState = (next: LoadingState) => {
    if (scope.disposed || next === state) return;
    clearTimeout(timer);
    const from = button.offsetWidth;
    state = next;
    button.setAttribute('data-mk-state', next);
    if (next === 'loading') {
      button.setAttribute('aria-busy', 'true');
      button.setAttribute('aria-disabled', 'true');
    } else {
      button.removeAttribute('aria-busy');
      button.removeAttribute('aria-disabled');
    }
    status.textContent = next === 'idle' ? '' : labels[next];
    const working = next !== 'idle';
    // Content: the label for idle; the icon (and the state's text unless compact) otherwise.
    label.hidden = working;
    icon.hidden = !working;
    text.hidden = !working || compact;
    text.textContent = working ? labels[next] : '';
    if (working) drawIcon(next);
    else icon.replaceChildren();
    // The width glides from the old content's to the new one's.
    if (!reduced() && from > 0) {
      gsap.killTweensOf(button, 'width');
      button.style.width = '';
      const to = button.offsetWidth;
      if (Math.abs(to - from) > 1) keep(gsap.fromTo(button, { width: from }, { width: to, duration: 0.4, ease: EASE.swatch, clearProps: 'width' }));
      const entering = working ? (compact ? [icon] : [icon, text]) : [label];
      keep(gsap.fromTo(entering.filter((part) => part !== icon), { opacity: 0, filter: 'blur(6px)', y: 4 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: 0.25, ease: 'power2.out', clearProps: 'opacity,filter,transform' }));
    }
    if (next === 'error') keep(shake(button));
    if (next === 'success' || next === 'error') {
      if (resetAfter) timer = setTimeout(() => setState('idle'), resetAfter);
    }
    options.onStateChange?.(next);
    root.dispatchEvent(new CustomEvent('mk:state-change', { bubbles: true, detail: { state: next } }));
  };

  const run = async (action = options.action) => {
    if (state === 'loading' || scope.disposed) return false;
    setState('loading');
    try {
      await action?.();
      if (scope.disposed) return true;
      setState('success');
      return true;
    } catch {
      if (scope.disposed) return false;
      setState('error');
      return false;
    }
  };

  scope.on(button, 'click', (event) => {
    if (state === 'loading') {
      // Inert while working, but still focusable (aria-disabled, not disabled).
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    keep(press(button));
    if (options.action) void run();
  });

  return {
    setState,
    run,
    get state() {
      return state;
    },
    destroy: () => scope.dispose(),
  };
}
