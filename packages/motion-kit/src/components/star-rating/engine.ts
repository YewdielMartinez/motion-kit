import { gsap, ELASTIC, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { numberFormat } from '../../core/dates';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { burst } from '../../motion/micro';

/*
 * Star rating on native radios (arrow keys and forms come from the platform).
 * Pointing previews the stars in a 20 ms cascade; choosing one springs it from
 * 1.4 (elastic), throws a small burst and the label ("Excelente") changes with
 * a blur. allowClear lets a click on the chosen star clear it. readonly draws a
 * value (fractions too) as an image with its value as the name.
 */

export interface StarRatingOptions {
  max?: number;
  value?: number;
  /** Form name (default 'rating'). */
  name?: string;
  /** Accessible name of the group (default 'Valoración'). */
  label?: string;
  /** One text per star, shown and read for the chosen value. */
  labels?: string[];
  readonly?: boolean;
  allowClear?: boolean;
  disabled?: boolean;
  onChange?: (value: number) => void;
}

export interface StarRatingInstance extends Instance {
  setValue(value: number, notify?: boolean): void;
  readonly value: number;
}

const STAR = 'M12 3.2l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.6l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z';
const LABELS = ['Mala', 'Regular', 'Buena', 'Muy buena', 'Excelente'];
let sequence = 0;

const star = () => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const back = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  back.setAttribute('d', STAR);
  back.dataset.mkPart = 'empty';
  const front = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  front.setAttribute('d', STAR);
  front.dataset.mkPart = 'full';
  svg.append(back, front);
  return svg;
};

export function createStarRating(root: HTMLElement | null, options: StarRatingOptions = {}): StarRatingInstance {
  if (!root) return inert({ setValue() {}, value: 0 });
  registerMotion();
  const scope = createScope();
  const max = Math.max(1, Math.min(10, Math.round(Number.isFinite(options.max) ? options.max! : 5)));
  const texts = options.labels ?? (max === 5 ? LABELS : []);
  const clamp = (n: number) => Math.max(0, Math.min(max, n));
  let value = clamp(Number.isFinite(options.value) ? options.value! : 0);
  const name = options.name ?? `rating-${++sequence}`;

  const group = document.createElement('div');
  group.dataset.mkStars = '';
  const caption = document.createElement('span');
  caption.dataset.mkStarLabel = '';
  root.append(group, caption);
  scope.add(() => {
    group.remove();
    caption.remove();
  });
  scope.attr(root, 'data-mk-ready', '');
  scope.attr(root, 'style', root.getAttribute('style'));

  const stars: HTMLElement[] = [];
  const inputs: HTMLInputElement[] = [];
  if (options.readonly) {
    group.setAttribute('role', 'img');
    for (let i = 1; i <= max; i++) {
      const item = document.createElement('span');
      item.dataset.mkStar = String(i);
      item.append(star());
      group.append(item);
      stars.push(item);
    }
  } else {
    group.setAttribute('role', 'radiogroup');
    group.setAttribute('aria-label', options.label ?? 'Valoración');
    for (let i = 1; i <= max; i++) {
      const item = document.createElement('label');
      item.dataset.mkStar = String(i);
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = name;
      input.value = String(i);
      input.className = 'mk-sr-only';
      input.disabled = Boolean(options.disabled);
      input.setAttribute('aria-label', texts[i - 1] ? `${i} de ${max}: ${texts[i - 1]}` : `${i} de ${max}`);
      item.append(input, star());
      group.append(item);
      stars.push(item);
      inputs.push(input);
    }
  }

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

  const svgs = () => stars.map((item) => item.querySelector('svg')!);
  /** Light the stars up to `upto` (fractions fill the last one partly). */
  const light = (upto: number) => {
    stars.forEach((item, i) => {
      const fill = Math.max(0, Math.min(1, upto - i));
      item.style.setProperty('--mk-star-fill', `${(fill * 100).toFixed(1)}%`);
      item.toggleAttribute('data-mk-on', fill >= 1);
    });
  };
  const describe = () => {
    const text = value ? texts[Math.ceil(value) - 1] ?? '' : '';
    if (options.readonly) {
      const shown = numberFormat(root, { maximumFractionDigits: 1 }).format(value);
      group.setAttribute('aria-label', `${options.label ?? 'Valoración'}: ${shown} de ${max}`);
      caption.textContent = shown;
      return;
    }
    if (caption.textContent === text) return;
    if (reduced() || !caption.textContent) {
      caption.textContent = text;
      return;
    }
    gsap.killTweensOf(caption);
    keep(
      gsap
        .timeline()
        .to(caption, { opacity: 0, filter: 'blur(4px)', y: -3, duration: 0.12 })
        .call(() => {
          caption.textContent = text;
        })
        .fromTo(caption, { opacity: 0, filter: 'blur(4px)', y: 3 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: 0.25, clearProps: 'all' }),
    );
  };
  const paint = () => {
    inputs.forEach((input, i) => (input.checked = i + 1 === value));
    light(value);
    describe();
  };

  const choose = (next: number, notify: boolean, animate: boolean) => {
    if (scope.disposed) return;
    const target = clamp(Math.round(next));
    if (target === value) return;
    value = target;
    paint();
    if (animate && target && !reduced()) {
      const item = stars[target - 1]!;
      keep(gsap.fromTo(item.querySelector('svg'), { scale: 1.45, rotation: -12 }, { scale: 1, rotation: 0, duration: 0.8, ease: ELASTIC, clearProps: 'all' }));
      keep(gsap.fromTo(svgs().slice(0, target - 1), { scale: 0.8 }, { scale: 1, duration: 0.4, ease: 'back.out(3)', stagger: 0.03, clearProps: 'all' }));
      keep(burst(item, { count: 6, distance: 22, size: 5, colors: ['var(--mk-star-color)'] }));
    }
    if (!notify) return;
    options.onChange?.(value);
    root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { value } }));
  };

  if (!options.readonly) {
    let preview = 0;
    scope.on(group, 'pointerover', (event) => {
      const item = (event.target as Element | null)?.closest<HTMLElement>('[data-mk-star]');
      if (!item || options.disabled) return;
      const upto = Number(item.dataset.mkStar);
      if (upto === preview) return;
      const from = preview;
      preview = upto;
      scope.attr(root, 'data-mk-preview', String(upto));
      light(upto);
      if (!reduced() && upto > from) keep(gsap.fromTo(svgs().slice(from, upto), { scale: 0.85 }, { scale: 1, duration: 0.3, ease: 'back.out(3)', stagger: 0.02, clearProps: 'all' }));
    });
    scope.on(group, 'pointerleave', () => {
      preview = 0;
      scope.attr(root, 'data-mk-preview', null);
      light(value);
    });
    // A click on the chosen star (allowClear) clears it: radios cannot uncheck themselves.
    let before = 0;
    scope.on(group, 'pointerdown', () => {
      before = value;
    });
    scope.on(group, 'click', (event) => {
      const input = (event.target as Element | null)?.closest('input');
      if (!input || !options.allowClear) return;
      if (Number(input.value) === before && before === value) {
        before = -1;
        choose(0, true, false);
      }
    });
    for (const input of inputs) scope.on(input, 'change', () => choose(Number(input.value), true, true));
  }
  paint();

  return {
    setValue: (next, notify = false) => choose(next, notify, !notify),
    get value() {
      return value;
    },
    destroy: () => scope.dispose(),
  };
}
