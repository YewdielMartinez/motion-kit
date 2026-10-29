'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { toHex, toHsva } from '../../core/color';
import { createColorPicker, type ColorPickerInstance, type ColorPickerOptions } from './engine';

export interface ColorPickerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onInput' | 'onChange' | 'defaultValue'>, Omit<ColorPickerOptions, 'value'> {
  /** Controlled colour; without it the picker keeps its own (defaultValue). */
  value?: string;
  defaultValue?: string;
}

/** <ColorPicker value={color} onInput={setColor} alpha /> or <ColorPicker inline … />. */
export function ColorPicker({ value, defaultValue, alpha, format, swatches, label, name, disabled, inline, eyedropper, onInput, onChange, className, ...props }: ColorPickerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<ColorPickerInstance | null>(null);
  const input = useLatest(onInput);
  const change = useLatest(onChange);
  const start = useRef(value ?? defaultValue);
  const key = JSON.stringify(swatches ?? null);
  useIsomorphicLayoutEffect(() => {
    const created = createColorPicker(ref.current, {
      value: value ?? start.current,
      alpha,
      format,
      swatches,
      label,
      name,
      disabled,
      inline,
      eyedropper,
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
  }, [alpha, format, key, label, name, disabled, inline, eyedropper]);
  useIsomorphicLayoutEffect(() => {
    if (value !== undefined && instance.current && instance.current.value !== toHex(toHsva(value))) instance.current.setColor(value, false);
  }, [value]);
  return <div {...props} ref={ref} className={['mk-color-picker', className].filter(Boolean).join(' ')} />;
}
