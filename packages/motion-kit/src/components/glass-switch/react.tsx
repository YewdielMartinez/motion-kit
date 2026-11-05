'use client';

import { useRef, type LabelHTMLAttributes, type ReactNode, type Ref } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createGlassSwitch, type GlassSwitchInstance, type GlassSwitchOptions } from './engine';

export interface GlassSwitchProps extends Omit<LabelHTMLAttributes<HTMLLabelElement>, 'onChange' | 'defaultChecked'>, Omit<GlassSwitchOptions, 'checked' | 'onChange'> {
  /** Controlled state; without it the switch keeps its own (defaultChecked). */
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  /** The live engine (setChecked, toggle, input). */
  instanceRef?: Ref<GlassSwitchInstance>;
  /** The visible label, beside the switch. */
  children?: ReactNode;
}

const assign = <T,>(target: Ref<T> | undefined, value: T | null) => {
  if (typeof target === 'function') target(value);
  else if (target) (target as { current: T | null }).current = value;
};

/**
 * <GlassSwitch checked={wifi} onChange={setWifi}>Wi-Fi</GlassSwitch>
 * <GlassSwitch icons="theme" label="Modo oscuro" defaultChecked />
 */
export function GlassSwitch({ checked, defaultChecked, onChange, name, value, label, disabled, required, size, icons, solid, duration, instanceRef, className, children, ...props }: GlassSwitchProps) {
  const ref = useRef<HTMLLabelElement>(null);
  const instance = useRef<GlassSwitchInstance | null>(null);
  const change = useLatest(onChange);
  const start = useRef(checked ?? defaultChecked ?? false);
  useIsomorphicLayoutEffect(() => {
    const created = createGlassSwitch(ref.current, {
      checked: checked ?? start.current,
      name,
      value,
      label,
      disabled,
      required,
      size,
      icons,
      solid,
      duration,
      onChange: (next) => change.current?.(next),
    });
    instance.current = created;
    assign(instanceRef, created);
    return () => {
      start.current = created.checked;
      assign(instanceRef, null);
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, value, label, disabled, required, size, icons, solid, duration]);
  useIsomorphicLayoutEffect(() => {
    if (checked !== undefined && instance.current && instance.current.checked !== checked) instance.current.setChecked(checked);
  }, [checked]);
  return (
    <label {...props} ref={ref} className={['mk-glass-switch', className].filter(Boolean).join(' ')}>
      {children}
    </label>
  );
}
