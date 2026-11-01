'use client';
import { useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createRadioGroup, type RadioGroupOptions, type RadioGroupInstance } from './engine';

export interface RadioGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onInput' | 'defaultValue' | 'children' | 'dangerouslySetInnerHTML'>, Omit<RadioGroupOptions, 'value' | 'defaultValue'> {
  value?: string | null;
  defaultValue?: string | null;
  instanceRef?: MutableRefObject<RadioGroupInstance | null>;
  /** The engine owns this component's DOM. */
  children?: never;
  dangerouslySetInnerHTML?: never;
}
export function RadioGroup({ value, defaultValue, items, name, label, disabled, required, error, variant, onChange, instanceRef, className, children: _children, dangerouslySetInnerHTML: _html, ...props }: RadioGroupProps) {
  const root = useRef<HTMLDivElement>(null);
  const engine = useRef<RadioGroupInstance | null>(null);
  const latestValue = useLatest(value);
  const change = useLatest(onChange);
  
  const baseline = useRef(value !== undefined ? value : defaultValue);
  const current = useRef(baseline.current);
  const reconcile = () => queueMicrotask(() => {
    if (latestValue.current !== undefined) engine.current?.setValue(latestValue.current, false);
  });
  useIsomorphicLayoutEffect(() => {
    const created = createRadioGroup(root.current, {
      items, name, label, disabled, required, error, variant, value: latestValue.current !== undefined ? latestValue.current : current.current, defaultValue: baseline.current,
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
  }, [items, name, label, disabled, required, error, variant]);
  useIsomorphicLayoutEffect(() => {
    if (value !== undefined) engine.current?.setValue(value, false);
  });
  useIsomorphicLayoutEffect(() => {
    if (!instanceRef) return;
    instanceRef.current = engine.current;
    return () => { instanceRef.current = null; };
  }, [instanceRef, items, name, label, disabled, required, error, variant]);
  return <div {...props} ref={root} className={['mk-radio-group', className].filter(Boolean).join(' ')} />;
}

