import { createScope } from '../../core/scope';
import { registerMotion } from '../../core/gsap';
import { inert, type Instance } from '../../core/types';
import { formatTime, parseTime, timeMinutes, to12, to24 } from '../../core/segments';
import { createSegmentField, type SegmentValues } from '../../core/segment-field';

/*
 * Time field: hour, minute (and second) segments in the locale's order, with
 * a.m./p.m. where the locale writes 12 hours. The value is always 24 h text
 * ("13:05"). Arrows step with wrap and the digits roll; typing fills and moves
 * on; a pill glides to the focused segment (core/segment-field.ts). min/max
 * mark the group invalid (one shake when it becomes invalid) but the value is
 * still reported, like a native input.
 */

export interface TimeFieldOptions {
  /** 'HH:MM' or 'HH:MM:SS' (24 h). */
  value?: string | null;
  locale?: string;
  /** 12 or 24; default: the locale's. */
  hourCycle?: 12 | 24;
  seconds?: boolean;
  /** Arrow step of the minutes (and seconds). */
  minuteStep?: number;
  min?: string;
  max?: string;
  /** Accessible name of the group (default 'Hora'). */
  label?: string;
  /** Hidden input with the 24 h text. */
  name?: string;
  disabled?: boolean;
  readOnly?: boolean;
  onChange?: (value: string | null) => void;
}

export interface TimeFieldInstance extends Instance {
  setValue(value: string | null, animate?: boolean): void;
  focus(): void;
  readonly value: string | null;
}

export function createTimeField(root: HTMLElement | null, options: TimeFieldOptions = {}): TimeFieldInstance {
  if (!root) return inert({ setValue() {}, focus() {}, value: null });
  registerMotion();
  const scope = createScope();
  const locale = options.locale ?? root.closest('[lang]')?.getAttribute('lang') ?? 'es';
  const seconds = Boolean(options.seconds);
  const step = options.minuteStep && options.minuteStep > 0 ? Math.round(options.minuteStep) : 1;
  const min = parseTime(options.min);
  const max = parseTime(options.max);
  let value: string | null = null;
  let invalid = false;

  const hidden = options.name ? document.createElement('input') : null;
  const field = createSegmentField(root, {
    kind: 'time',
    locale,
    hour12: options.hourCycle ? options.hourCycle === 12 : undefined,
    seconds,
    steps: { minute: step, second: step },
    disabled: options.disabled,
    readOnly: options.readOnly,
    onChange: (values) => {
      update(values);
      options.onChange?.(value);
      root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { value } }));
    },
  });
  scope.add(() => field.destroy());
  field.element.setAttribute('aria-label', options.label ?? 'Hora');
  if (hidden) {
    hidden.type = 'hidden';
    hidden.name = options.name!;
    root.append(hidden);
    scope.add(() => hidden.remove());
  }
  scope.attr(root, 'data-mk-ready', '');
  const twelve = field.element.querySelector('[data-mk-segment="dayPeriod"]') !== null;

  const update = (values: SegmentValues, initial = false) => {
    const complete = values.hour != null && values.minute != null && (!seconds || values.second != null) && (!twelve || values.dayPeriod != null);
    const time = complete ? { hour: twelve ? to24(values.hour!, values.dayPeriod!) : values.hour!, minute: values.minute!, second: values.second ?? 0 } : null;
    value = time ? formatTime(time, seconds) : null;
    if (hidden) hidden.value = value ?? '';
    const out = !!time && ((!!min && timeMinutes(time) < timeMinutes(min)) || (!!max && timeMinutes(time) > timeMinutes(max)));
    field.invalid(out, out && !invalid && !initial);
    invalid = out;
  };

  const setValue = (next: string | null, animate = true) => {
    if (scope.disposed) return;
    const time = parseTime(next);
    if (!time) field.setValues({ hour: null, minute: null, second: null, dayPeriod: null }, animate);
    else if (twelve) {
      const { hour, period } = to12(time.hour);
      field.setValues({ hour, dayPeriod: period, minute: time.minute, second: time.second }, animate);
    } else field.setValues({ hour: time.hour, minute: time.minute, second: time.second }, animate);
    update(field.values(), true);
  };
  setValue(options.value ?? null, false);

  return {
    setValue,
    focus: () => field.focus('first'),
    get value() {
      return value;
    },
    destroy: () => scope.dispose(),
  };
}
