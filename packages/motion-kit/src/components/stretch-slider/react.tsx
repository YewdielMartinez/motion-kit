'use client';

import { useRef, type CSSProperties, type HTMLAttributes, type MutableRefObject, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createStretchSlider, type StretchSliderInstance, type StretchSliderOptions } from './engine';

type Drawn = 'value' | 'leftIcon' | 'rightIcon' | 'trackColor' | 'fillColor' | 'iconColor' | 'height' | 'activeHeight';

export interface StretchSliderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>, Omit<StretchSliderOptions, Drawn> {
  /** Uncontrolled start (default: the middle). */
  defaultValue?: number;
  /** Controlled value. */
  value?: number;
  /** Start icon: a Material Symbols name ("volume_mute") or any node. */
  leftIcon?: ReactNode;
  /** End icon: a Material Symbols name ("volume_up") or any node. */
  rightIcon?: ReactNode;
  trackColor?: string;
  fillColor?: string;
  iconColor?: string;
  /** Resting thickness (number = px). */
  height?: number | string;
  /** Thickness on hover, drag and focus (number = px). */
  activeHeight?: number | string;
  instanceRef?: MutableRefObject<StretchSliderInstance | null>;
}

const px = (value: number | string | undefined) => (typeof value === 'number' ? `${value}px` : value);

function Icon({ side, icon }: { side: 'left' | 'right'; icon: ReactNode }) {
  if (icon === null || icon === undefined || icon === false || icon === '') return null;
  return (
    <span data-mk-part="icon" data-mk-side={side} aria-hidden="true">
      {typeof icon === 'string' ? <span className="mk-icon">{icon}</span> : icon}
    </span>
  );
}

/**
 * <StretchSlider label="Volumen" leftIcon="volume_mute" rightIcon="volume_up" defaultValue={40} onChange={setVolume} />
 * Drag past an end and the track stretches like rubber, then springs back.
 */
export function StretchSlider({
  min,
  max,
  step,
  value,
  defaultValue,
  isStepped,
  stepSize,
  leftIcon,
  rightIcon,
  maxOverflow,
  showValue,
  valuePosition,
  name,
  label,
  disabled,
  formatValue,
  onChange,
  onCommit,
  trackColor,
  fillColor,
  iconColor,
  height,
  activeHeight,
  instanceRef,
  className,
  style,
  ...props
}: StretchSliderProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<StretchSliderInstance | null>(null);
  const edited = useRef<number | undefined>(undefined);
  const change = useLatest(onChange);
  const settle = useLatest(onCommit);
  const format = useLatest(formatValue);
  const current = useLatest(value);
  const formatted = formatValue !== undefined;
  const start = value ?? defaultValue;
  useIsomorphicLayoutEffect(() => {
    const created = createStretchSlider(ref.current, {
      min,
      max,
      step,
      isStepped,
      stepSize,
      maxOverflow,
      showValue,
      valuePosition,
      name,
      label,
      disabled,
      value: current.current ?? edited.current ?? start,
      formatValue: formatted ? (n) => format.current?.(n) ?? String(n) : undefined,
      onChange: (n) => change.current?.(n),
      onCommit: (n) => settle.current?.(n),
    });
    instance.current = created;
    if (instanceRef) instanceRef.current = created;
    return () => {
      edited.current = created.value;
      created.destroy();
      instance.current = null;
      if (instanceRef) instanceRef.current = null;
    };
    // `start` only seeds the first creation; edits and `value` take over after it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [min, max, step, isStepped, stepSize, maxOverflow, showValue, valuePosition, name, label, disabled, formatted]);
  useIsomorphicLayoutEffect(() => {
    if (value !== undefined) instance.current?.setValue(value, false);
  }, [value]);
  const vars: Record<string, string | undefined> = {
    '--mk-stretch-track': trackColor,
    '--mk-stretch-fill': fillColor,
    '--mk-stretch-icon': iconColor,
    '--mk-stretch-height': px(height),
    '--mk-stretch-height-active': px(activeHeight),
  };
  const drawn = Object.fromEntries(Object.entries(vars).filter(([, v]) => v !== undefined && v !== ''));
  return (
    <div {...props} ref={ref} className={['mk-stretch-slider', className].filter(Boolean).join(' ')} style={{ ...drawn, ...style } as CSSProperties}>
      <Icon side="left" icon={leftIcon} />
      <div data-mk-part="rail">
        <input type="range" defaultValue={start} />
      </div>
      <Icon side="right" icon={rightIcon} />
    </div>
  );
}
