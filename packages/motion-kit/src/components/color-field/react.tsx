'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { toHex, toHsva } from '../../core/color';
import { createColorField, type ColorFieldInstance, type ColorFieldOptions } from './engine';

export interface ColorFieldProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>, Omit<ColorFieldOptions, 'value'> {
  /** Controlled colour; without it the field keeps its own (defaultValue). */
  value?: string;
  defaultValue?: string;
}

/** <ColorField value={color} onChange={setColor} format="rgb" />. The engine creates the input. */
export function ColorField({ value, defaultValue, format, alpha, label, name, disabled, readOnly, onChange, className, ...props }: ColorFieldProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<ColorFieldInstance | null>(null);
  const change = useLatest(onChange);
  const start = useRef(value ?? defaultValue);
  useIsomorphicLayoutEffect(() => {
    const created = createColorField(ref.current, {
      value: value ?? start.current,
      format,
      alpha,
      label,
      name,
      disabled,
      readOnly,
      onChange: (hex, color) => change.current?.(hex, color),
    });
    instance.current = created;
    return () => {
      start.current = created.value;
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [format, alpha, label, name, disabled, readOnly]);
  useIsomorphicLayoutEffect(() => {
    if (value !== undefined && instance.current && instance.current.value !== toHex(toHsva(value))) instance.current.setColor(value, false);
  }, [value]);
  return <div {...props} ref={ref} className={['mk-color-field', className].filter(Boolean).join(' ')} />;
}
