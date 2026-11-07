'use client';
import { useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createStepper, type StepperOptions, type StepperInstance } from './engine';

export interface StepperProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onInput' | 'defaultValue' | 'children' | 'dangerouslySetInnerHTML'>, Omit<StepperOptions, 'value' | 'defaultValue'> {
  value?: number;
  defaultValue?: number;
  instanceRef?: MutableRefObject<StepperInstance | null>;
  /** The engine owns this component's DOM. */
  children?: never;
  dangerouslySetInnerHTML?: never;
}
export function Stepper({ value, defaultValue, items, label, name, variant, linear, disabled, readOnly, onChange, instanceRef, className, children: _children, dangerouslySetInnerHTML: _html, ...props }: StepperProps) {
  const root = useRef<HTMLDivElement>(null);
  const engine = useRef<StepperInstance | null>(null);
  const latestValue = useLatest(value);
  const change = useLatest(onChange);
  
  const baseline = useRef(value !== undefined ? value : defaultValue);
  const current = useRef(baseline.current);
  const reconcile = () => queueMicrotask(() => {
    if (latestValue.current !== undefined) engine.current?.setValue(latestValue.current, false);
  });
  useIsomorphicLayoutEffect(() => {
    const created = createStepper(root.current, {
      items, label, name, variant, linear, disabled, readOnly, value: latestValue.current !== undefined ? latestValue.current : current.current, defaultValue: baseline.current,
      onChange: (next) => { change.current?.(next); reconcile(); },
      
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
  }, [items, label, name, variant, linear, disabled, readOnly]);
  useIsomorphicLayoutEffect(() => {
    if (value !== undefined) engine.current?.setValue(value, false);
  });
  useIsomorphicLayoutEffect(() => {
    if (!instanceRef) return;
    instanceRef.current = engine.current;
    return () => { instanceRef.current = null; };
  }, [instanceRef, items, label, name, variant, linear, disabled, readOnly]);
  return <div {...props} ref={root} className={['mk-stepper', className].filter(Boolean).join(' ')} />;
}

