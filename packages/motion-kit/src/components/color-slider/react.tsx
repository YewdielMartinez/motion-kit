'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { toHex, toHsva } from '../../core/color';
import { createColorSlider, type ColorSliderInstance, type ColorSliderOptions } from './engine';

export interface ColorSliderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onInput' | 'onChange' | 'defaultValue'>, Omit<ColorSliderOptions, 'value'> {
  /** Controlled colour; without it the slider keeps its own (defaultValue). */
  value?: string;
  defaultValue?: string;
}

/** <ColorSlider channel="hue" value={color} onInput={setColor} />. */
export function ColorSlider({ value, defaultValue, channel, label, orientation, step, showValue, name, disabled, onInput, onChange, className, ...props }: ColorSliderProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<ColorSliderInstance | null>(null);
  const input = useLatest(onInput);
  const change = useLatest(onChange);
  const start = useRef(value ?? defaultValue);
  useIsomorphicLayoutEffect(() => {
    const created = createColorSlider(ref.current, {
      value: value ?? start.current,
      channel,
      label,
      orientation,
      step,
      showValue,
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
  }, [channel, label, orientation, step, showValue, name, disabled]);
  useIsomorphicLayoutEffect(() => {
    if (value !== undefined && instance.current && instance.current.value !== toHex(toHsva(value))) instance.current.setColor(value, false);
  }, [value]);
  return <div {...props} ref={ref} className={['mk-color-slider', className].filter(Boolean).join(' ')} />;
}
