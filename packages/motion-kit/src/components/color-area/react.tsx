'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { toHex, toHsva } from '../../core/color';
import { createColorArea, type ColorAreaInstance, type ColorAreaOptions } from './engine';

export interface ColorAreaProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onInput' | 'onChange' | 'defaultValue'>, Omit<ColorAreaOptions, 'value'> {
  /** Controlled colour; without it the area keeps its own (defaultValue). */
  value?: string;
  defaultValue?: string;
}

/** <ColorArea value={color} onInput={setColor} />. */
export function ColorArea({ value, defaultValue, label, step, name, disabled, onInput, onChange, className, ...props }: ColorAreaProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<ColorAreaInstance | null>(null);
  const input = useLatest(onInput);
  const change = useLatest(onChange);
  const start = useRef(value ?? defaultValue);
  useIsomorphicLayoutEffect(() => {
    const created = createColorArea(ref.current, {
      value: value ?? start.current,
      label,
      step,
      name,
      disabled,
      onInput: (hex, color) => input.current?.(hex, color),
      onChange: (hex, color) => change.current?.(hex, color),
    });
    instance.current = created;
    return () => {
      start.current = created.value;
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label, step, name, disabled]);
  useIsomorphicLayoutEffect(() => {
    if (value !== undefined && instance.current && instance.current.value !== toHex(toHsva(value))) instance.current.setColor(value, false);
  }, [value]);
  return <div {...props} ref={ref} className={['mk-color-area', className].filter(Boolean).join(' ')} />;
}
