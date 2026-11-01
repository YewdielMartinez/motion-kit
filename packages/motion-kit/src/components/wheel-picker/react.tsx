'use client';
import { useReducer, useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createWheelPicker, type WheelPickerInstance, type WheelPickerOptions } from './engine';

export interface WheelPickerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onInput' | 'defaultValue' | 'children' | 'dangerouslySetInnerHTML'>, WheelPickerOptions {
  defaultValue?: string;
  instanceRef?: { current: WheelPickerInstance | null };
}
export function WheelPicker({ items, value, defaultValue, name, label, disabled, visibleItems, itemHeight, onInput, onChange, instanceRef, className, ...props }: WheelPickerProps) {
  const ref = useRef<HTMLDivElement>(null), instance = useRef<WheelPickerInstance | null>(null);
  const changed = useLatest(onChange), input = useLatest(onInput), latestItems = useLatest(items);
  const controlled = useLatest(value);
  const [, refresh] = useReducer((revision: number) => revision + 1, 0);
  const last = useRef(value ?? defaultValue);
  useIsomorphicLayoutEffect(() => {
    const created = createWheelPicker(ref.current, { items: latestItems.current, value: value ?? last.current, name, label, disabled, visibleItems, itemHeight,
      onInput: next => { last.current = next; input.current?.(next); }, onChange: next => { last.current = next; changed.current?.(next); if (controlled.current !== undefined) refresh(); } });
    instance.current = created;
    return () => { last.current = created.value; created.destroy(); instance.current = null; };
  }, [name, label, disabled, visibleItems, itemHeight]);
  const key = JSON.stringify(items ?? []);
  useIsomorphicLayoutEffect(() => { instance.current?.setItems(items ?? []); }, [key]);
  useIsomorphicLayoutEffect(() => { if (value !== undefined) instance.current?.setValue(value); });
  useIsomorphicLayoutEffect(() => {
    if (instanceRef) instanceRef.current = instance.current;
    return () => { if (instanceRef) instanceRef.current = null; };
  }, [instanceRef, name, label, disabled, visibleItems, itemHeight]);
  const domProps: HTMLAttributes<HTMLDivElement> = { ...props };
  delete domProps.children; delete domProps.dangerouslySetInnerHTML;
  return <div {...domProps} ref={ref} className={['mk-wheel-picker', className].filter(Boolean).join(' ')} />;
}
