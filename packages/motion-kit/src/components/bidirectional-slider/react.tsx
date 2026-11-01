'use client';
import { useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createBidirectionalSlider, type BidirectionalSliderInstance, type BidirectionalSliderOptions } from './engine';

export interface BidirectionalSliderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onInput'>, BidirectionalSliderOptions {
  instanceRef?: MutableRefObject<BidirectionalSliderInstance | null>;
}

/** <BidirectionalSlider label="Volumen" icons="volume" value={volume} onChange={setVolume} /> */
export function BidirectionalSlider({ min, max, origin, step, value, disabled, name, label, icons, formatValue, onInput, onChange, instanceRef, className, ...props }: BidirectionalSliderProps) {
  const ref = useRef<HTMLDivElement>(null);
  const input = useLatest(onInput);
  const change = useLatest(onChange);
  const format = useLatest(formatValue);
  const instance = useRef<BidirectionalSliderInstance | null>(null);
  useIsomorphicLayoutEffect(() => {
    const created = createBidirectionalSlider(ref.current, {
      min,
      max,
      origin,
      step,
      value,
      disabled,
      name,
      label,
      icons,
      formatValue: formatValue ? (n) => format.current!(n) : undefined,
      onInput: (n) => input.current?.(n),
      onChange: (n) => change.current?.(n),
    });
    instance.current = created;
    if (instanceRef) instanceRef.current = created;
    return () => {
      created.destroy();
      instance.current = null;
      if (instanceRef) instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [min, max, origin, step, disabled, name, label, icons]);
  useIsomorphicLayoutEffect(() => {
    if (value !== undefined && instance.current && instance.current.value !== value) instance.current.setValue(value);
  }, [value]);
  return <div {...props} ref={ref} className={['mk-bidirectional-slider', className].filter(Boolean).join(' ')} />;
}
