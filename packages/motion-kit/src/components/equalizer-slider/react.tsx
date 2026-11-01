'use client';
import { useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createEqualizerSlider, type EqualizerSliderOptions, type EqualizerSliderInstance } from './engine';

export interface EqualizerSliderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onInput' | 'defaultValue' | 'children' | 'dangerouslySetInnerHTML'>, Omit<EqualizerSliderOptions, 'value' | 'defaultValue'> {
  value?: number;
  defaultValue?: number;
  instanceRef?: MutableRefObject<EqualizerSliderInstance | null>;
  /** The engine owns this component's DOM. */
  children?: never;
  dangerouslySetInnerHTML?: never;
}
export function EqualizerSlider({ value, defaultValue, min, max, step, label, name, disabled, error, formatValue, waveform, bars, onChange, onInput, instanceRef, className, children: _children, dangerouslySetInnerHTML: _html, ...props }: EqualizerSliderProps) {
  const root = useRef<HTMLDivElement>(null);
  const engine = useRef<EqualizerSliderInstance | null>(null);
  const latestValue = useLatest(value);
  const change = useLatest(onChange);
  const input = useLatest(onInput);
  const baseline = useRef(value !== undefined ? value : defaultValue);
  const current = useRef(baseline.current);
  const reconcile = () => queueMicrotask(() => {
    if (latestValue.current !== undefined) engine.current?.setValue(latestValue.current, false);
  });
  useIsomorphicLayoutEffect(() => {
    const created = createEqualizerSlider(root.current, {
      min, max, step, label, name, disabled, error, formatValue, waveform, bars, value: latestValue.current !== undefined ? latestValue.current : current.current, defaultValue: baseline.current,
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
  }, [min, max, step, label, name, disabled, error, formatValue, waveform, bars]);
  useIsomorphicLayoutEffect(() => {
    if (value !== undefined) engine.current?.setValue(value, false);
  });
  useIsomorphicLayoutEffect(() => {
    if (!instanceRef) return;
    instanceRef.current = engine.current;
    return () => { instanceRef.current = null; };
  }, [instanceRef, min, max, step, label, name, disabled, error, formatValue, waveform, bars]);
  return <div {...props} ref={root} className={['mk-equalizer-slider', className].filter(Boolean).join(' ')} />;
}

