import { gsap, EASE, registerMotion } from '../../src/core/gsap';
import { reduced } from '../../src/core/reduced';
import { createScope } from '../../src/core/scope';
import { rollDigits, shake } from '../../src/motion/micro';
import { dayPeriodNames, fieldLayout, segmentLimits, segmentText, stepSegment, typeDigit, type SegmentType } from './segments';

/*
 * A segmented field (date or time) inside `parent`: one spinbutton per segment
 * in the locale's order, literals between them. Segments are contenteditable
 * with inputmode="numeric" so phones open the number pad; every edit is
 * intercepted (keydown on desktop, beforeinput on phones) and the DOM text is
 * always written by the controller. Arrows step with wrap and the digits roll
 * in the direction of the change; typing fills a segment and moves on; a pill
 * glides to the focused segment on Melonmind's swing curve.
 */

export type SegmentValues = Partial<Record<SegmentType, number | null>>;

export interface SegmentFieldOptions {
  kind: 'date' | 'time';
  locale?: string;
  hour12?: boolean;
  seconds?: boolean;
  /** Arrow step per segment (e.g. { minute: 15 }). */
  steps?: Partial<Record<SegmentType, number>>;
  /** Accessible name per segment. */
  labels?: Partial<Record<SegmentType, string>>;
  /** Where an empty segment starts on an arrow key (default: today / this hour). */
  start?: Partial<Record<SegmentType, number>>;
  disabled?: boolean;
  readOnly?: boolean;
  onChange?: (values: SegmentValues) => void;
}

export interface SegmentField {
  /** The [data-mk-segments] group. */
  readonly element: HTMLElement;
  values(): SegmentValues;
  setValues(values: SegmentValues, animate?: boolean): void;
  focus(which?: 'first' | 'last'): void;
  /** aria-invalid on the group; `shakeIt` also shakes it once. */
  invalid(on: boolean, shakeIt?: boolean): void;
  destroy(): void;
}

const LABELS: Record<SegmentType, string> = { year: 'año', month: 'mes', day: 'día', hour: 'hora', minute: 'minutos', second: 'segundos', dayPeriod: 'a. m./p. m.' };
const BIG_STEP: Record<SegmentType, number> = { year: 5, month: 2, day: 7, hour: 2, minute: 15, second: 15, dayPeriod: 1 };
const SEPARATORS = /^[/.:\-\s,]$/;

export function createSegmentField(parent: HTMLElement, options: SegmentFieldOptions): SegmentField {
  registerMotion();
  const scope = createScope();
  const hour12 = options.kind === 'time' ? (options.hour12 ?? undefined) : false;
  const layout = fieldLayout(options.locale, options.kind, { hour12, seconds: options.seconds });
  const twelve = layout.some((part) => part.type === 'dayPeriod');
  const periods = dayPeriodNames(options.locale);
  const now = new Date();
  const start: Record<SegmentType, number> = {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
    hour: twelve ? now.getHours() % 12 || 12 : now.getHours(),
    minute: 0,
    second: 0,
    dayPeriod: now.getHours() < 12 ? 0 : 1,
    ...options.start,
  };

  const group = document.createElement('div');
  group.dataset.mkSegments = '';
  group.setAttribute('role', 'group');
  const focusPill = document.createElement('span');
  focusPill.dataset.mkSegmentFocus = '';
  focusPill.setAttribute('aria-hidden', 'true');
  group.append(focusPill);

  const values: SegmentValues = {};
  const segments: HTMLElement[] = [];
  for (const part of layout) {
    if (part.type === 'literal') {
      const literal = document.createElement('span');
      literal.dataset.mkSegmentLiteral = '';
      literal.setAttribute('aria-hidden', 'true');
      literal.textContent = part.text;
      group.append(literal);
      continue;
    }
    const type = part.type;
    values[type] = null;
    const segment = document.createElement('span');
    segment.dataset.mkSegment = type;
    segment.setAttribute('role', 'spinbutton');
    segment.setAttribute('aria-label', options.labels?.[type] ?? LABELS[type]);
    if (!options.disabled) {
      segment.tabIndex = 0;
      segment.setAttribute('contenteditable', options.readOnly ? 'false' : 'true');
    } else segment.setAttribute('aria-disabled', 'true');
    segment.setAttribute('inputmode', type === 'dayPeriod' ? 'text' : 'numeric');
    segment.setAttribute('spellcheck', 'false');
    segment.setAttribute('autocorrect', 'off');
    segment.setAttribute('enterkeyhint', 'next');
    group.append(segment);
    segments.push(segment);
  }
  parent.append(group);
  scope.add(() => group.remove());

  const typeOf = (segment: HTMLElement) => segment.dataset.mkSegment as SegmentType;
  const limitsOf = (type: SegmentType) => segmentLimits(type, { year: values.year, month: values.month, hour12: twelve });
  let buffer = '';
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

  const paint = (segment: HTMLElement, direction: 1 | -1 | 0) => {
    const type = typeOf(segment);
    const value = values[type] ?? null;
    const text = buffer && segment === document.activeElement && value === null ? buffer.padStart(type === 'year' ? 4 : 2, '–') : segmentText(type, value, periods);
    const { min, max } = limitsOf(type);
    segment.setAttribute('aria-valuemin', String(min));
    segment.setAttribute('aria-valuemax', String(max));
    if (value === null) {
      segment.removeAttribute('aria-valuenow');
      segment.setAttribute('aria-valuetext', 'vacío');
    } else {
      segment.setAttribute('aria-valuenow', String(value));
      segment.setAttribute('aria-valuetext', text);
    }
    segment.toggleAttribute('data-mk-empty', value === null);
    if (direction && segment.textContent !== text) keep(rollDigits(segment, text, direction, 0.28));
    else segment.textContent = text;
  };

  const complete = () => segments.every((segment) => values[typeOf(segment)] !== null);
  const changed = () => {
    // A shorter month pulls the day in (31 → 28 in February).
    if (values.day != null) {
      const { max } = limitsOf('day');
      if (values.day > max) {
        values.day = max;
        const day = segments.find((segment) => typeOf(segment) === 'day');
        if (day) paint(day, -1);
      }
    }
    group.toggleAttribute('data-mk-complete', complete());
    options.onChange?.({ ...values });
  };

  const set = (segment: HTMLElement, value: number | null, direction: 1 | -1 | 0) => {
    const type = typeOf(segment);
    if (values[type] === value) return;
    values[type] = value;
    paint(segment, direction);
    changed();
  };

  const move = (from: HTMLElement, by: 1 | -1) => {
    const next = segments[segments.indexOf(from) + by];
    if (next) next.focus();
  };

  const glide = (segment: HTMLElement) => {
    const box = { x: segment.offsetLeft, width: segment.offsetWidth };
    if (reduced() || focusPill.dataset.mkShown === undefined) gsap.set(focusPill, { ...box, opacity: 1 });
    else keep(gsap.to(focusPill, { ...box, opacity: 1, duration: 0.3, ease: EASE.swatch }));
    focusPill.dataset.mkShown = '';
  };

  const typeInto = (segment: HTMLElement, key: string) => {
    const type = typeOf(segment);
    if (type === 'dayPeriod') {
      const k = key.toLowerCase();
      const index = periods.findIndex((name) => name.toLowerCase().startsWith(k));
      const period = k === 'a' ? 0 : k === 'p' ? 1 : index;
      if (period >= 0) set(segment, period, period ? 1 : -1);
      return;
    }
    if (!/^\d$/.test(key)) {
      if (SEPARATORS.test(key) && values[type] !== null) move(segment, 1);
      return;
    }
    const typed = typeDigit(buffer, key, limitsOf(type));
    buffer = typed.done ? '' : typed.buffer;
    if (typed.value === null) paint(segment, 0);
    else set(segment, typed.value, 0);
    if (typed.value !== null && !reduced()) keep(gsap.fromTo(segment, { scale: 1.12 }, { scale: 1, duration: 0.25, ease: EASE.pop, clearProps: 'scale,transform' }));
    if (typed.done) move(segment, 1);
  };

  const erase = (segment: HTMLElement) => {
    const type = typeOf(segment);
    if (buffer) {
      buffer = buffer.slice(0, -1);
      set(segment, buffer ? Number(buffer) : null, 0);
      if (!buffer) paint(segment, 0);
      return;
    }
    if (values[type] === null) move(segment, -1);
    else set(segment, null, 0);
  };

  const editable = !options.disabled && !options.readOnly;
  for (const segment of segments) {
    paint(segment, 0);
    scope.on(segment, 'focus', () => {
      buffer = '';
      glide(segment);
    });
    scope.on(segment, 'blur', () => {
      buffer = '';
      paint(segment, 0);
    });
    scope.on(segment, 'keydown', (event) => {
      const key = event as KeyboardEvent;
      if (key.ctrlKey || key.metaKey || key.altKey || key.key === 'Tab') return;
      const type = typeOf(segment);
      const limits = limitsOf(type);
      const step = options.steps?.[type] ?? 1;
      const actions: Record<string, () => void> = {
        ArrowLeft: () => move(segment, -1),
        ArrowRight: () => move(segment, 1),
      };
      if (editable) {
        Object.assign(actions, {
          ArrowUp: () => set(segment, stepSegment(values[type] ?? null, step, limits, start[type]), 1),
          ArrowDown: () => set(segment, stepSegment(values[type] ?? null, -step, limits, start[type]), -1),
          PageUp: () => set(segment, stepSegment(values[type] ?? null, BIG_STEP[type] * step, limits, start[type]), 1),
          PageDown: () => set(segment, stepSegment(values[type] ?? null, -BIG_STEP[type] * step, limits, start[type]), -1),
          Home: () => set(segment, limits.min, -1),
          End: () => set(segment, limits.max, 1),
          Backspace: () => erase(segment),
          Delete: () => erase(segment),
        });
      }
      const action = actions[key.key];
      if (action) {
        event.preventDefault();
        // Backspace edits what is being typed; every other key starts over.
        if (key.key !== 'Backspace' && key.key !== 'Delete') buffer = '';
        action();
        return;
      }
      if (key.key.length === 1) {
        // Desktop typing: the controller writes the text, never the browser.
        event.preventDefault();
        if (editable) typeInto(segment, key.key);
      }
    });
    // Phones send their keys here (keydown says "Unidentified").
    scope.on(segment, 'beforeinput', (event) => {
      const input = event as InputEvent;
      event.preventDefault();
      if (!editable) return;
      if (input.inputType.startsWith('delete')) erase(segment);
      else for (const char of input.data ?? '') typeInto(segment, char);
    });
    // Pasting into one segment is ignored: the field is not a text box.
    scope.on(segment, 'paste', (event) => event.preventDefault());
  }
  scope.on(group, 'focusout', (event) => {
    if (!group.contains((event as FocusEvent).relatedTarget as Node | null)) {
      delete focusPill.dataset.mkShown;
      if (reduced()) gsap.set(focusPill, { opacity: 0 });
      else keep(gsap.to(focusPill, { opacity: 0, duration: 0.2, ease: 'power2.out' }));
    }
  });

  return {
    element: group,
    values: () => ({ ...values }),
    setValues(next, animate = false) {
      for (const segment of segments) {
        const type = typeOf(segment);
        if (!(type in next)) continue;
        const value = next[type] ?? null;
        if (values[type] === value) continue;
        const direction = animate && value !== null && (values[type] ?? -1) < value ? 1 : -1;
        values[type] = value;
        paint(segment, animate ? direction : 0);
      }
      group.toggleAttribute('data-mk-complete', complete());
    },
    focus(which = 'first') {
      const target = which === 'first' ? (segments.find((segment) => values[typeOf(segment)] === null) ?? segments[0]) : segments.at(-1);
      target?.focus();
    },
    invalid(on, shakeIt = false) {
      if (on) group.setAttribute('aria-invalid', 'true');
      else group.removeAttribute('aria-invalid');
      if (on && shakeIt) keep(shake(group));
    },
    destroy: () => scope.dispose(),
  };
}
