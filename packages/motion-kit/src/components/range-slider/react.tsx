'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createRangeSlider, type RangeSliderInstance, type RangeSliderOptions, type RangeValue } from './engine';

export interface RangeSliderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onInput' | 'defaultValue'>, RangeSliderOptions {
  /** Uncontrolled start; an array makes an interval. */
  defaultValue?: RangeValue;
  /** Show the formatted value beside the track (default true). */
  showOutput?: boolean;
}

/**
 * <RangeSlider min={0} max={100} defaultValue={[20, 80]} label="Precio" onChange={setRange} />.
 * Controlled with `value`; otherwise the edited value survives rerenders and new bounds.
 */
export function RangeSlider({ min, max, step, value, defaultValue, disabled, name, label, formatValue, onInput, onChange, showOutput = true, className, ...props }: RangeSliderProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<RangeSliderInstance | null>(null);
  const edited = useRef<RangeValue | undefined>(undefined);
  const input = useLatest(onInput);
  const change = useLatest(onChange);
  const format = useLatest(formatValue);
  const formatted = formatValue !== undefined;
  const start = value ?? defaultValue;
  const count = Array.isArray(start) ? 2 : 1;
  const current = useLatest(value);
  useIsomorphicLayoutEffect(() => {
    const created = createRangeSlider(ref.current, {
      min,
      max,
      step,
      disabled,
      name,
      label,
      value: current.current ?? edited.current ?? start,
      formatValue: formatted ? (n) => format.current?.(n) ?? String(n) : undefined,
      onInput: (next) => input.current?.(next),
      onChange: (next) => change.current?.(next),
    });
    instance.current = created;
    return () => {
      edited.current = created.value;
      created.destroy();
      instance.current = null;
    };
    // `start` only seeds the first creation; edits and `value` take over after it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [min, max, step, disabled, name, label, formatted, count]);
  const valueKey = JSON.stringify(value);
  useIsomorphicLayoutEffect(() => {
    if (value !== undefined) instance.current?.setValue(value, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valueKey]);
  const initial = Array.isArray(start) ? start : [start ?? min ?? 0];
  return (
    <div {...props} ref={ref} className={['mk-range-slider', className].filter(Boolean).join(' ')}>
      <div data-mk-range-track="">
        {initial.map((n, i) => (
          <input key={i} type="range" data-mk-range-input="" defaultValue={n} />
        ))}
      </div>
      {showOutput && <output data-mk-range-output="" />}
    </div>
  );
}
