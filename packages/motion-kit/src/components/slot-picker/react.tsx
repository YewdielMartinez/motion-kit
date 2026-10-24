'use client';

import { useRef, type HTMLAttributes, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createSlotPicker, type SlotPickerInstance, type SlotPickerOptions } from './engine';

export interface SlotPickerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'>, SlotPickerOptions {
  /** Form field name: a hidden input carries "YYYY-MM-DDTHH:mm". */
  name?: string;
  labels?: SlotPickerOptions['labels'] & { previous?: string; next?: string };
  /** Rendered under the times (e.g. a submit button). */
  actions?: ReactNode;
}

export function SlotPicker({
  date, value, slots, min, max, closedDays, isDisabled, firstDay, locale, labels, onChange, onDateChange,
  name, actions, className, ...props
}: SlotPickerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<SlotPickerInstance | null>(null);
  const kept = useRef<string | Date | null>(null);
  const change = useLatest(onChange);
  const dateChange = useLatest(onDateChange);
  const disabledFn = useLatest(isDisabled);
  // A function source is read through a ref (inline functions do not reload);
  // lists and maps reload when their content changes.
  const source = useLatest(slots);
  const slotsKey = typeof slots === 'function' ? 'function' : JSON.stringify(slots ?? []);
  const stable = () => {
    const current = source.current;
    return typeof current === 'function' ? (d: Date) => (source.current as (day: Date) => string[] | Promise<string[]>)(d) : current ?? [];
  };
  useIsomorphicLayoutEffect(() => {
    const keep = kept.current;
    const created = createSlotPicker(ref.current, {
      date: date ?? (keep instanceof Date ? keep : undefined),
      value: value !== undefined ? value : typeof keep === 'string' ? keep : undefined,
      slots: stable(), min, max, closedDays, firstDay, locale, labels,
      isDisabled: (d) => disabledFn.current?.(d) ?? false,
      onChange: (v) => change.current?.(v),
      onDateChange: (d) => dateChange.current?.(d),
    });
    instance.current = created;
    return () => {
      kept.current = created.value ?? created.date;
      created.destroy();
      instance.current = null;
    };
    // `slots` updates in place; the rest recreates the picker.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, value, min, max, firstDay, locale, JSON.stringify(closedDays ?? [])]);
  const firstSlots = useRef(true);
  useIsomorphicLayoutEffect(() => {
    if (firstSlots.current) { firstSlots.current = false; return; }
    instance.current?.setSlots(stable());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slotsKey]);
  return (
    <div {...props} ref={ref} className={['mk-slot-picker', className].filter(Boolean).join(' ')}>
      <div className="mk-slot-picker__calendar">
        <div className="mk-slot-picker__month">
          <h3 className="mk-slot-picker__title" data-mk-slot-title />
          <button type="button" className="mk-slot-picker__nav" data-mk-slot-prev aria-label={labels?.previous ?? 'Mes anterior'}>←</button>
          <button type="button" className="mk-slot-picker__nav" data-mk-slot-next aria-label={labels?.next ?? 'Mes siguiente'}>→</button>
        </div>
        <div data-mk-slot-days />
      </div>
      <div className="mk-slot-picker__panel">
        <p className="mk-slot-picker__heading" data-mk-slot-heading />
        <div data-mk-slot-times />
        {name && <input type="hidden" name={name} data-mk-slot-value />}
        {actions && <div className="mk-slot-picker__actions">{actions}</div>}
      </div>
    </div>
  );
}
