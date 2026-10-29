import { gsap, EASE, registerMotion } from './gsap';
import { reduced } from './reduced';
import { createScope } from './scope';
import { rollDigits, shake } from '../motion/micro';
import {
  BIG_STEP, dayPeriods, defaultHour12, formatSegment, segmentLayout, segmentLimits, stepSegment, typeDigit,
  type SegmentType, type SegmentValues,
} from './segments';

export type { SegmentValues } from './segments';

/*
 * Segmented field controller (time-field, date-range-picker): one
 * role="spinbutton" per segment in the locale's order, inside a group it
 * appends to `root`. Segments are contenteditable with inputmode="numeric" so
 * phones open the number pad, but every edit is intercepted (keydown on
 * desktop, beforeinput on phones) and the controller writes the text. Arrows
 * step with wrap and the digits roll in the direction of the change; typing
 * fills a segment and moves to the next; Backspace erases, then moves back; a
 * pill glides behind the focused segment (swing curve).
 */

export interface SegmentFieldOptions {
  kind: 'date' | 'time' | 'datetime';
  locale: string;
  /** Time and datetime; default: the locale's. */
  hour12?: boolean;
  seconds?: boolean;
  /** Arrow step per segment (default 1). */
  steps?: Partial<Record<SegmentType, number>>;
  /** Accessible names of the segments. */
  labels?: Partial<Record<SegmentType, string>>;
  disabled?: boolean;
  readOnly?: boolean;
  /** Any value changed (by the person or by setValues with notify). */
  onChange?: (values: SegmentValues) => void;
}

export interface SegmentField {
  /** The group: [data-mk-segments] role="group". */
  readonly element: HTMLElement;
  values(): SegmentValues;
  /** Keys the field does not have are ignored; null empties a segment. No onChange. */
  setValues(values: SegmentValues, animate?: boolean): void;
  /** aria-invalid on the group; `shakeIt` shakes it once. */
  invalid(on: boolean, shakeIt?: boolean): void;
  focus(which?: 'first' | 'last'): void;
  destroy(): void;
}

const LABELS: Record<SegmentType, string> = {
  day: 'día',
  month: 'mes',
  year: 'año',
  hour: 'hora',
  minute: 'minutos',
  second: 'segundos',
  dayPeriod: 'a. m./p. m.',
};

const placeholder = (type: SegmentType, language: string) => {
  if (type === 'year') return language === 'es' ? 'aaaa' : 'yyyy';
  if (type === 'day') return 'dd';
  if (type === 'month') return 'mm';
  return '––';
};

interface Segment {
  type: SegmentType;
  element: HTMLElement;
  limits: [number, number];
  step: number;
  value: number | null;
}

export function createSegmentField(root: HTMLElement, options: SegmentFieldOptions): SegmentField {
  registerMotion();
  const scope = createScope();
  const language = options.locale.split('-')[0]!.toLowerCase();
  const hour12 = options.kind === 'date' ? false : (options.hour12 ?? defaultHour12(options.locale));
  const periods = dayPeriods(options.locale);
  const layout = segmentLayout(options.kind, options.locale, { hour12, seconds: options.seconds });
  const editable = !options.disabled && !options.readOnly;

  const group = document.createElement('div');
  group.dataset.mkSegments = '';
  group.setAttribute('role', 'group');
  if (options.disabled) group.setAttribute('aria-disabled', 'true');
  const pill = document.createElement('span');
  pill.dataset.mkSegmentFocus = '';
  pill.setAttribute('aria-hidden', 'true');
  group.append(pill);

  const segments: Segment[] = [];
  for (const part of layout) {
    if ('literal' in part) {
      const literal = document.createElement('span');
      literal.dataset.mkSegmentLiteral = '';
      literal.setAttribute('aria-hidden', 'true');
      literal.textContent = part.literal;
      group.append(literal);
      continue;
    }
    const { type } = part;
    const element = document.createElement('span');
    element.dataset.mkSegment = type;
    element.setAttribute('role', 'spinbutton');
    element.setAttribute('aria-label', options.labels?.[type] ?? LABELS[type]);
    element.setAttribute('tabindex', options.disabled ? '-1' : '0');
    element.setAttribute('spellcheck', 'false');
    element.setAttribute('autocorrect', 'off');
    element.setAttribute('autocapitalize', 'off');
    element.setAttribute('enterkeyhint', 'next');
    element.setAttribute('inputmode', type === 'dayPeriod' ? 'text' : 'numeric');
    if (editable) element.setAttribute('contenteditable', 'true');
    if (options.disabled) element.setAttribute('aria-disabled', 'true');
    if (options.readOnly) element.setAttribute('aria-readonly', 'true');
    const limits = segmentLimits(type, hour12);
    element.setAttribute('aria-valuemin', String(limits[0]));
    element.setAttribute('aria-valuemax', String(limits[1]));
    group.append(element);
    const step = Math.max(1, Math.round(options.steps?.[type] ?? 1));
    segments.push({ type, element, limits, step, value: null });
  }
  root.append(group);
  scope.add(() => group.remove());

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
    gsap.killTweensOf([pill, group]);
  });

  /** Typing in progress: the segment and the digits typed so far. */
  let typing: { segment: Segment; buffer: string } | null = null;
  const partialYear = (segment: Segment) => segment.type === 'year' && typing?.segment === segment && typing.buffer !== '';

  const text = (segment: Segment) => {
    if (partialYear(segment)) return typing!.buffer;
    return segment.value === null ? placeholder(segment.type, language) : formatSegment(segment.type, segment.value, periods);
  };
  const paint = (segment: Segment, direction: 1 | -1 | 0 = 0) => {
    const shown = text(segment);
    const { element } = segment;
    if (direction && !reduced() && segment.value !== null && element.textContent) keep(rollDigits(element, shown, direction, 0.28));
    else element.textContent = shown;
    element.toggleAttribute('data-mk-empty', segment.value === null && !partialYear(segment));
    if (segment.value === null) {
      element.removeAttribute('aria-valuenow');
      element.setAttribute('aria-valuetext', 'Vacío');
    } else {
      element.setAttribute('aria-valuenow', String(segment.value));
      element.setAttribute('aria-valuetext', shown);
    }
  };
  segments.forEach((segment) => paint(segment));

  const values = (): SegmentValues => {
    const out: SegmentValues = {};
    for (const segment of segments) out[segment.type] = partialYear(segment) ? null : segment.value;
    return out;
  };
  let last = JSON.stringify(values());
  const notify = () => {
    const now = JSON.stringify(values());
    if (now === last) return;
    last = now;
    options.onChange?.(values());
  };

  const set = (segment: Segment, value: number | null, direction: 1 | -1 | 0 = 0) => {
    segment.value = value;
    paint(segment, direction);
  };

  const indexOf = (element: Element | null) => segments.findIndex((segment) => segment.element === element);
  const focusAt = (index: number) => segments[index]?.element.focus();

  /** Leaving a segment ends its typing; a partial year is taken as typed. */
  const endTyping = () => {
    if (!typing) return;
    const { segment, buffer } = typing;
    typing = null;
    if (segment.type === 'year' && buffer) {
      const year = Number(buffer);
      set(segment, year >= segment.limits[0] ? year : segment.value);
    } else paint(segment);
    notify();
  };

  // The focus pill glides behind the focused segment.
  let pillShown = false;
  const movePill = (segment: Segment) => {
    const box = { x: segment.element.offsetLeft, width: segment.element.offsetWidth };
    if (!pillShown || reduced()) {
      gsap.set(pill, box);
      if (!reduced()) keep(gsap.to(pill, { opacity: 1, duration: 0.15, ease: 'power2.out' }));
    } else keep(gsap.to(pill, { ...box, opacity: 1, duration: 0.35, ease: EASE.swatch, overwrite: 'auto' }));
    pillShown = true;
  };

  const typeInto = (segment: Segment, digit: string) => {
    const index = segments.indexOf(segment);
    const buffer = typing?.segment === segment ? typing.buffer : '';
    const result = typeDigit(buffer, digit, segment.limits);
    typing = result.buffer ? { segment, buffer: result.buffer } : null;
    if (result.value !== null) set(segment, result.value);
    else if (segment.type === 'year') paint(segment);
    else if (typing) segment.element.textContent = result.buffer.padStart(2, '0');
    notify();
    if (result.done && index < segments.length - 1) focusAt(index + 1);
  };

  const erase = (segment: Segment) => {
    const index = segments.indexOf(segment);
    if (segment.value === null && !partialYear(segment)) {
      if (index > 0) focusAt(index - 1);
      return;
    }
    typing = null;
    set(segment, null);
    notify();
  };

  const stepBy = (segment: Segment, delta: number, step: number) => {
    typing = null;
    const before = segment.value;
    const next = stepSegment(before, delta, segment.limits, step);
    if (next === before) return;
    const wrapped = before !== null && (delta > 0 ? next < before : next > before);
    const direction = (delta > 0) !== wrapped ? 1 : -1;
    set(segment, next, before === null ? 0 : direction);
    notify();
  };

  scope.on(group, 'keydown', (event) => {
    const key = event as KeyboardEvent;
    const index = indexOf(key.target as Element);
    const segment = segments[index];
    if (!segment) return;
    if (key.metaKey || key.ctrlKey || key.altKey) return;
    if (key.key === 'Tab') return;
    if (key.key === 'ArrowLeft' || key.key === 'ArrowRight') {
      key.preventDefault();
      focusAt(index + (key.key === 'ArrowLeft' ? -1 : 1));
      return;
    }
    if (key.key === 'Enter') return;
    // Everything else is ours: contenteditable must not write by itself.
    if (key.key.length === 1 || ['Backspace', 'Delete', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(key.key)) key.preventDefault();
    if (!editable) return;
    const { type, step } = segment;
    switch (key.key) {
      case 'ArrowUp':
        return stepBy(segment, step, step);
      case 'ArrowDown':
        return stepBy(segment, -step, step);
      case 'PageUp':
        return stepBy(segment, Math.max(step, BIG_STEP[type]), step);
      case 'PageDown':
        return stepBy(segment, -Math.max(step, BIG_STEP[type]), step);
      case 'Home':
      case 'End': {
        typing = null;
        const target = key.key === 'Home' ? segment.limits[0] : segment.limits[1];
        if (target !== segment.value) {
          set(segment, target, segment.value === null ? 0 : target > segment.value ? 1 : -1);
          notify();
        }
        return;
      }
      case 'Backspace':
      case 'Delete':
        return erase(segment);
    }
    if (type === 'dayPeriod') {
      const letter = key.key.toLowerCase();
      const match = periods.findIndex((period) => period.toLowerCase().replace(/[^\p{L}]/gu, '').startsWith(letter));
      if (match >= 0 && /\p{L}/u.test(letter)) {
        if (segment.value !== match) {
          set(segment, match, match ? 1 : -1);
          notify();
        }
        if (index < segments.length - 1) focusAt(index + 1);
      }
      return;
    }
    if (/^\d$/.test(key.key)) typeInto(segment, key.key);
  });

  // Phones send beforeinput instead of key codes: read what they meant, write nothing.
  scope.on(group, 'beforeinput', (event) => {
    const input = event as InputEvent;
    const segment = segments[indexOf(input.target as Element)];
    if (!segment) return;
    input.preventDefault();
    if (!editable) return;
    if (input.inputType.startsWith('delete')) return erase(segment);
    for (const character of input.data ?? '') {
      const current = segments[indexOf(document.activeElement)] ?? segment;
      if (/\d/.test(character) && current.type !== 'dayPeriod') typeInto(current, character);
      else if (current.type === 'dayPeriod') {
        const match = periods.findIndex((period) => period.toLowerCase().startsWith(character.toLowerCase()));
        if (match >= 0) {
          set(current, match);
          notify();
        }
      }
    }
  });
  // Paste, drop and IME composition must not leave stray text either.
  scope.on(group, 'paste', (event) => event.preventDefault());
  scope.on(group, 'drop', (event) => event.preventDefault());

  scope.on(group, 'focusin', (event) => {
    const segment = segments[indexOf(event.target as Element)];
    if (!segment) return;
    if (typing && typing.segment !== segment) endTyping();
    typing = null;
    movePill(segment);
    // The caret is hidden; select the text so the whole segment reads as active.
    const selection = typeof getSelection === 'function' ? getSelection() : null;
    try {
      selection?.selectAllChildren(segment.element);
      selection?.collapseToEnd();
    } catch {
      // jsdom without a full selection model.
    }
  });
  scope.on(group, 'focusout', (event) => {
    const next = (event as FocusEvent).relatedTarget as Node | null;
    const leaving = segments[indexOf(event.target as Element)];
    if (leaving && typing?.segment === leaving) endTyping();
    if (next && group.contains(next)) return;
    pillShown = false;
    if (reduced()) gsap.set(pill, { opacity: 0 });
    else keep(gsap.to(pill, { opacity: 0, duration: 0.15, ease: 'power2.in' }));
  });

  return {
    element: group,
    values,
    setValues(next, animate = false) {
      typing = null;
      for (const segment of segments) {
        if (!(segment.type in next)) continue;
        const raw = next[segment.type];
        const value = raw === null || raw === undefined ? null : Math.min(segment.limits[1], Math.max(segment.limits[0], Math.round(raw)));
        if (value === segment.value) continue;
        const direction = !animate || value === null || segment.value === null ? 0 : value > segment.value ? 1 : -1;
        set(segment, value, direction);
      }
      last = JSON.stringify(values());
    },
    invalid(on, shakeIt = false) {
      if (on) group.setAttribute('aria-invalid', 'true');
      else group.removeAttribute('aria-invalid');
      if (on && shakeIt) keep(shake(group));
    },
    focus(which = 'first') {
      const target = which === 'last' ? segments[segments.length - 1] : segments[0];
      target?.element.focus();
    },
    destroy: () => scope.dispose(),
  };
}
