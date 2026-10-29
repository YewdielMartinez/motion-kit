import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { burst, press } from '../../motion/micro';

/*
 * Hold to confirm: the same button is held (pointer, Space or Enter) while a
 * fill runs across it for `duration`; the button presses in a little and its
 * label changes with a blur. Letting go early springs the fill back. Holding
 * to the end confirms: a press bounce, a check that draws itself, a ring of
 * particles, onConfirm / mk:confirm, and the button returns after `resetAfter`.
 * The hint ("Mantén pulsado para confirmar") is the button's description.
 */

export interface HoldConfirmOptions {
  /** Hold time in ms (default 1200). */
  duration?: number;
  /** Back to the start after confirming, in ms (default 1800; 0 keeps it confirmed). */
  resetAfter?: number;
  holdingLabel?: string;
  doneLabel?: string;
  hint?: string;
  disabled?: boolean;
  onConfirm?: () => void;
}

export interface HoldConfirmInstance extends Instance {
  reset(): void;
  readonly confirmed: boolean;
}

const CHECK = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" pathLength="1"/></svg>';
let sequence = 0;

export function createHoldConfirm(root: HTMLElement | null, options: HoldConfirmOptions = {}): HoldConfirmInstance {
  const button = root ? ((root.matches('button') ? root : root.querySelector('button')) as HTMLButtonElement | null) : null;
  if (!root || !button) return inert({ reset() {}, confirmed: false });
  registerMotion();
  const scope = createScope();
  const duration = Number.isFinite(options.duration) && options.duration! > 0 ? options.duration! : 1200;
  const resetAfter = Number.isFinite(options.resetAfter) ? Math.max(0, options.resetAfter!) : 1800;
  const made: Element[] = [];
  const add = <T extends Element>(parent: Element, element: T, first = false) => {
    if (first) parent.prepend(element);
    else parent.append(element);
    made.push(element);
    return element;
  };
  scope.add(() => made.forEach((element) => element.remove()));

  // The label: the authored text, kept in a span that swaps with a blur.
  const authored = [...button.childNodes];
  const label = document.createElement('span');
  label.dataset.mkHoldLabel = '';
  label.append(...authored);
  button.append(label);
  scope.add(() => {
    label.remove();
    button.append(...authored);
  });
  const fill = add(button, document.createElement('span'), true);
  fill.dataset.mkHoldFill = '';
  fill.setAttribute('aria-hidden', 'true');
  const check = add(button, document.createElement('span'));
  check.dataset.mkHoldCheck = '';
  check.innerHTML = CHECK;
  const hint = add(root === button ? button : root, document.createElement('span'));
  hint.className = 'mk-sr-only';
  hint.id = `mk-hold-${++sequence}`;
  hint.textContent = options.hint ?? 'Mantén pulsado para confirmar';
  const live = add(root === button ? button : root, document.createElement('span'));
  live.className = 'mk-sr-only';
  live.setAttribute('role', 'status');

  scope.attr(button, 'type', button.getAttribute('type') ?? 'button');
  scope.attr(button, 'aria-describedby', [button.getAttribute('aria-describedby'), hint.id].filter(Boolean).join(' '));
  scope.attr(button, 'data-mk-hold', '');
  scope.attr(button, 'style', button.getAttribute('style'));
  if (options.disabled) scope.attr(button, 'disabled', '');
  scope.attr(root, 'data-mk-ready', '');

  let holding = false;
  let confirmed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let back: ReturnType<typeof setTimeout> | undefined;
  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    // Finished ones leave as new ones arrive: the animation's own onComplete stays untouched.
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };
  scope.add(() => {
    clearTimeout(timer);
    clearTimeout(back);
    for (const effect of effects) effect.kill();
    effects.clear();
    gsap.killTweensOf([fill, button, label, check]);
  });

  /** Show `text`, or the authored content again with null. */
  let showing: string | null = null;
  const write = (text: string | null) => {
    showing = text;
    if (text === null) label.replaceChildren(...authored);
    else label.textContent = text;
  };
  const swap = (text: string | null) => {
    if (showing === text) return;
    if (reduced()) {
      write(text);
      return;
    }
    gsap.killTweensOf(label);
    keep(
      gsap
        .timeline()
        .to(label, { opacity: 0, filter: 'blur(6px)', y: -4, duration: 0.12, ease: 'power2.in' })
        .call(() => write(text))
        .fromTo(label, { opacity: 0, filter: 'blur(6px)', y: 4 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: 0.25, ease: EASE.pop, clearProps: 'all' }),
    );
  };

  const setProgress = (value: number, seconds: number, ease: string) => {
    gsap.killTweensOf(fill, 'scaleX');
    if (reduced() || seconds === 0) gsap.set(fill, { scaleX: value });
    else keep(gsap.to(fill, { scaleX: value, duration: seconds, ease }));
  };

  const start = () => {
    if (holding || confirmed || button.disabled || scope.disposed) return;
    holding = true;
    scope.attr(button, 'data-mk-holding', '');
    swap(options.holdingLabel ?? 'Mantén pulsado…');
    setProgress(1, duration / 1000, 'power1.in');
    if (!reduced()) keep(gsap.to(button, { scale: 0.96, duration: duration / 1000, ease: 'power1.out' }));
    clearTimeout(timer);
    timer = setTimeout(confirm, duration);
  };

  const cancel = () => {
    if (!holding) return;
    holding = false;
    clearTimeout(timer);
    scope.attr(button, 'data-mk-holding', null);
    swap(null);
    setProgress(0, 0.5, EASE.swatch);
    if (!reduced()) keep(gsap.to(button, { scale: 1, duration: 0.5, ease: EASE.click, clearProps: 'scale,transform' }));
  };

  const reset = () => {
    if (scope.disposed) return;
    clearTimeout(back);
    confirmed = false;
    holding = false;
    scope.attr(button, 'data-mk-confirmed', null);
    scope.attr(button, 'data-mk-holding', null);
    swap(null);
    setProgress(0, 0.4, 'power2.out');
  };

  function confirm() {
    if (!holding || scope.disposed) return;
    holding = false;
    confirmed = true;
    scope.attr(button!, 'data-mk-holding', null);
    scope.attr(button!, 'data-mk-confirmed', '');
    setProgress(1, 0, 'none');
    gsap.killTweensOf(button, 'scale');
    gsap.set(button, { clearProps: 'scale,transform' });
    keep(press(button));
    swap(options.doneLabel ?? 'Confirmado');
    const path = check.querySelector('path');
    if (path && !reduced()) keep(gsap.fromTo(path, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.45, delay: 0.1, ease: 'power2.out' }));
    keep(burst(button, { count: 8, distance: 34, colors: ['currentColor'] }));
    live.textContent = options.doneLabel ?? 'Confirmado';
    options.onConfirm?.();
    root!.dispatchEvent(new CustomEvent('mk:confirm', { bubbles: true }));
    if (resetAfter) back = setTimeout(reset, resetAfter);
  }

  scope.on(button, 'pointerdown', (event) => {
    const pointer = event as PointerEvent;
    if (pointer.button !== 0) return;
    pointer.preventDefault();
    button.focus({ preventScroll: true });
    start();
  });
  for (const type of ['pointerup', 'pointerleave', 'pointercancel']) scope.on(button, type, cancel);
  scope.on(button, 'keydown', (event) => {
    const key = event as KeyboardEvent;
    if (key.key !== ' ' && key.key !== 'Enter') return;
    key.preventDefault();
    if (!key.repeat) start();
  });
  scope.on(button, 'keyup', (event) => {
    const key = (event as KeyboardEvent).key;
    if (key === ' ' || key === 'Enter') cancel();
  });
  scope.on(button, 'blur', cancel);
  // A plain click (no hold) must not submit a form or act.
  scope.on(button, 'click', (event) => event.preventDefault());
  scope.on(button, 'contextmenu', (event) => {
    if (holding) event.preventDefault();
  });
  gsap.set(fill, { scaleX: 0 });

  return {
    reset,
    get confirmed() {
      return confirmed;
    },
    destroy: () => scope.dispose(),
  };
}
