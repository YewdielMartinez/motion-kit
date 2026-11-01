'use client';
import { useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createTemperatureSlider, type TemperatureSliderOptions, type TemperatureSliderInstance } from './engine';

export interface TemperatureSliderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onInput' | 'defaultValue' | 'children' | 'dangerouslySetInnerHTML'>, Omit<TemperatureSliderOptions, 'value' | 'defaultValue'> {
  value?: number;
  defaultValue?: number;
  instanceRef?: MutableRefObject<TemperatureSliderInstance | null>;
  /** The engine owns this component's DOM. */
  children?: never;
  dangerouslySetInnerHTML?: never;
}
export function TemperatureSlider({ value, defaultValue, min, max, step, label, name, disabled, error, formatValue, unit, onChange, onInput, instanceRef, className, children: _children, dangerouslySetInnerHTML: _html, ...props }: TemperatureSliderProps) {
  const root = useRef<HTMLDivElement>(null);
  const engine = useRef<TemperatureSliderInstance | null>(null);
  const latestValue = useLatest(value);
  const change = useLatest(onChange);
  const input = useLatest(onInput);
  const baseline = useRef(value !== undefined ? value : defaultValue);
  const current = useRef(baseline.current);
  const reconcile = () => queueMicrotask(() => {
    if (latestValue.current !== undefined) engine.current?.setValue(latestValue.current, false);
  });
  useIsomorphicLayoutEffect(() => {
    const created = createTemperatureSlider(root.current, {
      min, max, step, label, name, disabled, error, formatValue, unit, value: latestValue.current !== undefined ? latestValue.current : current.current, defaultValue: baseline.current,
      onChange: (next) => { change.current?.(next); reconcile(); },
      onInput: (next) => { input.current?.(next); if (input.current || !change.current) reconcile(); },
    });
    engine.current = created;
    const form = root.current?.closest('form');
    const pending = new Set<ReturnType<typeof setTimeout>>();
    const reset = (event: Event) => {
      const timer = setTimeout(() => {
        pending.delete(timer);
        if (!event.defaultPrevented && latestValue.current !== undefined) created.setValue(latestValue.current, false);
      }, 0);
      pending.add(timer);
    };
    form?.addEventListener('reset', reset);
    return () => {
      form?.removeEventListener('reset', reset);
      pending.forEach((timer) => clearTimeout(timer));
      current.current = created.value; created.destroy(); engine.current = null;
    };
    // Callbacks and controlled value are read through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [min, max, step, label, name, disabled, error, formatValue]);
  // A unit change converts and glides in place instead of remounting the slider.
  useIsomorphicLayoutEffect(() => {
    const next = unit === 'F' ? 'F' : 'C';
    if (engine.current && engine.current.unit !== next) engine.current.setUnit(next, { min, max, step });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unit]);
  useIsomorphicLayoutEffect(() => {
    if (value !== undefined) engine.current?.setValue(value, false);
  });
  useIsomorphicLayoutEffect(() => {
    if (!instanceRef) return;
    instanceRef.current = engine.current;
    return () => { instanceRef.current = null; };
  }, [instanceRef, min, max, step, label, name, disabled, error, formatValue]);
  return <div {...props} ref={root} className={['mk-temperature-slider', className].filter(Boolean).join(' ')} />;
}

