import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { scorePassword, type PasswordChecks, type PasswordScore } from './score';

/*
 * Password strength: a native password field with a show/hide toggle (the eye
 * swaps with a blur), a four-segment meter whose segments light up one after
 * another and change colour by level (error → warning → good → strong), a label
 * that changes with a blur and a list of requirements whose checks draw
 * themselves. A polite status announces the level once typing pauses.
 */

export interface PasswordStrengthOptions {
  minLength?: number;
  /** Replace the built-in scoring. */
  score?: (value: string) => PasswordScore;
  /** Below this score the field reports itself invalid (setCustomValidity). */
  requireScore?: number;
  labels?: { show?: string; hide?: string; invalid?: string; checks?: Partial<Record<keyof PasswordChecks, string>> };
  onChange?: (result: PasswordScore) => void;
}

export interface PasswordStrengthInstance extends Instance {
  readonly score: number;
  readonly value: string;
}

const EYE = 'M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z';
const PUPIL = 'M12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z';
const SLASH = 'M4 4l16 16';
const CHECK = 'M5 12.5l4.5 4.5L19 7.5';
const ORDER: Array<keyof PasswordChecks> = ['length', 'lower', 'upper', 'number', 'symbol'];
let sequence = 0;

const icon = (paths: string[], part: string) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.dataset.mkPart = part;
  for (const d of paths) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    path.setAttribute('pathLength', '1');
    svg.append(path);
  }
  return svg;
};

export function createPasswordStrength(root: HTMLElement | null, options: PasswordStrengthOptions = {}): PasswordStrengthInstance {
  if (!root) return inert({ score: 0, value: '' });
  registerMotion();
  const scope = createScope();
  const uid = `mk-password-${++sequence}`;
  const minLength = Number.isFinite(options.minLength) && options.minLength! > 0 ? Math.floor(options.minLength!) : 8;
  const score = options.score ?? ((value: string) => scorePassword(value, minLength));
  const labels = {
    show: 'Mostrar contraseña',
    hide: 'Ocultar contraseña',
    invalid: 'Elige una contraseña más fuerte.',
    ...options.labels,
    checks: { length: `Al menos ${minLength} caracteres`, lower: 'Una minúscula', upper: 'Una mayúscula', number: 'Un número', symbol: 'Un símbolo', ...options.labels?.checks },
  };
  const made: Element[] = [];
  scope.add(() => made.forEach((element) => element.remove()));

  let input = root.querySelector<HTMLInputElement>('input[type="password"], input[data-mk-password]');
  if (!input) {
    input = document.createElement('input');
    input.autocomplete = 'new-password';
    input.setAttribute('aria-label', 'Contraseña');
    root.append(input);
    made.push(input);
  }
  scope.attr(input, 'type', 'password');
  scope.attr(input, 'data-mk-password', '');
  const field = document.createElement('span');
  field.dataset.mkPasswordField = '';
  input.replaceWith(field);
  field.append(input);
  scope.add(() => field.replaceWith(input!));
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.dataset.mkPasswordToggle = '';
  toggle.setAttribute('aria-pressed', 'false');
  toggle.setAttribute('aria-label', labels.show);
  if (input.id) toggle.setAttribute('aria-controls', input.id);
  const eye = icon([EYE, PUPIL, SLASH], 'eye');
  toggle.append(eye);
  field.append(toggle);

  const meter = document.createElement('div');
  meter.dataset.mkPasswordMeter = '';
  meter.setAttribute('aria-hidden', 'true');
  const segments = Array.from({ length: 4 }, () => {
    const segment = document.createElement('span');
    segment.append(document.createElement('i'));
    meter.append(segment);
    return segment;
  });
  const label = document.createElement('span');
  label.dataset.mkPasswordLabel = '';
  meter.append(label);
  const list = document.createElement('ul');
  list.dataset.mkPasswordChecks = '';
  list.id = `${uid}-checks`;
  const items = ORDER.map((key) => {
    const item = document.createElement('li');
    item.dataset.mkCheck = key;
    item.append(icon([CHECK], 'check'), labels.checks[key] ?? key);
    list.append(item);
    return item;
  });
  const live = document.createElement('span');
  live.className = 'mk-sr-only';
  live.setAttribute('role', 'status');
  root.append(meter, list, live);
  made.push(meter, list, live);
  scope.attr(input, 'aria-describedby', [input.getAttribute('aria-describedby'), list.id].filter(Boolean).join(' '));
  scope.attr(root, 'data-mk-ready', '');

  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    // Finished ones leave as new ones arrive: the animation's own onComplete stays untouched.
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };
  let announce: ReturnType<typeof setTimeout> | undefined;
  scope.add(() => {
    clearTimeout(announce);
    for (const effect of effects) effect.kill();
    effects.clear();
  });

  let result = score(input.value);
  let lit = 0;
  const paint = (animate: boolean) => {
    const previous = lit;
    const level = input!.value ? Math.max(1, result.score) : 0;
    lit = level;
    scope.attr(root, 'data-mk-score', input!.value ? String(result.score) : null);
    const bars = segments.map((segment) => segment.firstElementChild as HTMLElement);
    if (!animate || reduced()) gsap.set(bars, { scaleX: (i: number) => (i < level ? 1 : 0) });
    else if (level > previous) keep(gsap.fromTo(bars.slice(previous, level), { scaleX: 0 }, { scaleX: 1, duration: 0.35, ease: EASE.swatch, stagger: 0.07 }));
    else if (level < previous) keep(gsap.to(bars.slice(level, previous).reverse(), { scaleX: 0, duration: 0.2, ease: 'power2.in', stagger: 0.04 }));
    if (label.textContent !== result.label) {
      if (!animate || reduced()) label.textContent = result.label;
      else {
        gsap.killTweensOf(label);
        keep(
          gsap
            .timeline()
            .to(label, { opacity: 0, filter: 'blur(4px)', y: -3, duration: 0.12 })
            .call(() => {
              label.textContent = result.label;
            })
            .fromTo(label, { opacity: 0, filter: 'blur(4px)', y: 3 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: 0.25, ease: EASE.pop, clearProps: 'all' }),
        );
      }
    }
    items.forEach((item, i) => {
      const met = result.checks[ORDER[i]!];
      if (item.hasAttribute('data-mk-met') === met) return;
      item.toggleAttribute('data-mk-met', met);
      const path = item.querySelector('path');
      if (met && path && animate && !reduced()) keep(gsap.fromTo(path, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.35, ease: 'power2.out' }));
    });
    if (Number.isFinite(options.requireScore)) input!.setCustomValidity(input!.value && result.score < options.requireScore! ? labels.invalid : '');
  };

  const update = () => {
    result = score(input!.value);
    paint(true);
    options.onChange?.(result);
    root.dispatchEvent(new CustomEvent('mk:strength', { bubbles: true, detail: { score: result.score, label: result.label, met: result.checks } }));
    clearTimeout(announce);
    announce = setTimeout(() => {
      if (!scope.disposed) live.textContent = input!.value ? `Fortaleza: ${result.label}` : '';
    }, 700);
  };

  scope.on(input, 'input', update);
  scope.on(toggle, 'click', () => {
    const show = input!.type === 'password';
    input!.type = show ? 'text' : 'password';
    toggle.setAttribute('aria-pressed', String(show));
    toggle.setAttribute('aria-label', show ? labels.hide : labels.show);
    root.toggleAttribute('data-mk-visible', show);
    const slash = eye.querySelectorAll('path')[2];
    if (!reduced()) {
      keep(gsap.fromTo(eye, { scale: 0.7, filter: 'blur(3px)' }, { scale: 1, filter: 'blur(0px)', duration: 0.35, ease: EASE.click, clearProps: 'all' }));
      if (slash) keep(gsap.fromTo(slash, { strokeDashoffset: show ? 1 : 0 }, { strokeDashoffset: show ? 0 : 1, duration: 0.3, ease: 'power2.out' }));
    } else if (slash) gsap.set(slash, { strokeDashoffset: show ? 0 : 1 });
  });
  scope.add(() => root.removeAttribute('data-mk-visible'));
  scope.add(() => input!.setCustomValidity(''));
  gsap.set(eye.querySelectorAll('path')[2]!, { strokeDasharray: 1, strokeDashoffset: 1 });
  for (const item of items) gsap.set(item.querySelector('path')!, { strokeDasharray: 1, strokeDashoffset: 0 });
  paint(false);

  return {
    get score() {
      return result.score;
    },
    get value() {
      return input!.value;
    },
    destroy: () => scope.dispose(),
  };
}
