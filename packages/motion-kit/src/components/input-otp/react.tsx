'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createInputOtp, type InputOtpOptions } from './engine';
export interface InputOtpProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onComplete' | 'defaultValue'>, InputOtpOptions {
  label?: string; name?: string; disabled?: boolean; required?: boolean; invalid?: boolean; defaultValue?: string;
}
export function InputOtp({ length, value, defaultValue, mask, onChange, onComplete, label = 'Código de verificación', name, disabled, required, invalid, className, ...props }: InputOtpProps) {
  const ref = useRef<HTMLDivElement>(null);
  const edited = useRef<string | undefined>(undefined);
  const change = useLatest(onChange);
  const complete = useLatest(onComplete);
  useIsomorphicLayoutEffect(() => {
    const instance = createInputOtp(ref.current, { length, value: value ?? edited.current, mask, onChange: (n) => change.current?.(n), onComplete: (n) => complete.current?.(n) });
    return () => { edited.current = instance.value; instance.destroy(); };
  }, [length, value, mask]);
  return <div {...props} ref={ref} className={['mk-input-otp', className].filter(Boolean).join(' ')}>
    <span data-mk-otp-slots aria-hidden="true" />
    <input data-mk-otp-input type="text" aria-label={label} name={name} defaultValue={value ?? defaultValue ?? ''} disabled={disabled} required={required} aria-invalid={invalid || undefined} />
  </div>;
}
