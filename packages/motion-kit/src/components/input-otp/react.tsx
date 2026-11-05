'use client';
import { useRef, type CSSProperties, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createInputOtp, type InputOtpInstance, type InputOtpOptions, type InputOtpStatus } from './engine';

export interface InputOtpProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'autoFocus'>, InputOtpOptions {
  /** Accessible name (kept from earlier versions; `ariaLabel` wins). */
  label?: string;
  name?: string;
  required?: boolean;
  /** aria-invalid on the input: every slot gets the danger ring. */
  invalid?: boolean;
}

/**
 * <InputOtp length={6} value={code} status={status} onChange={setCode} onComplete={verify} />.
 * `value` and `status` animate in place; the slot count, mask, caret and timing recreate the
 * engine and keep the code. After a reject the code is '' (onChange('')) and the engine is idle again:
 * set your status back to 'idle' in onChange so the next 'error' is a change.
 */
export function InputOtp({
  length,
  value,
  defaultValue,
  mask,
  caret,
  status = 'idle',
  disabled,
  autoFocus,
  ariaLabel,
  label,
  accentColor,
  inkColor,
  slotColor,
  digitColor,
  dangerColor,
  slotSize,
  gap,
  radius,
  bounce,
  settle,
  rise,
  cascade,
  onChange,
  onComplete,
  onStatusChange,
  name,
  required,
  invalid,
  className,
  style,
  ...props
}: InputOtpProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<InputOtpInstance | null>(null);
  const edited = useRef<string | undefined>(undefined);
  const kept = useRef<InputOtpStatus | undefined>(undefined);
  const mounted = useRef(false);
  const change = useLatest(onChange);
  const complete = useLatest(onComplete);
  const statusChange = useLatest(onStatusChange);
  const initialStatus = useLatest(status);
  useIsomorphicLayoutEffect(() => {
    const created = createInputOtp(ref.current, {
      length,
      value: value ?? edited.current,
      mask,
      caret,
      status: kept.current ?? initialStatus.current,
      autoFocus: autoFocus && !mounted.current,
      bounce,
      settle,
      rise,
      cascade,
      onChange: (next) => change.current?.(next),
      onComplete: (next) => complete.current?.(next),
      onStatusChange: (next) => statusChange.current?.(next),
    });
    instance.current = created;
    mounted.current = true;
    return () => {
      edited.current = created.value;
      kept.current = created.status === 'success' ? 'success' : 'idle';
      created.destroy();
      instance.current = null;
    };
    // value and status are applied below, in place.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [length, mask, caret, bounce, settle, rise, cascade]);
  useIsomorphicLayoutEffect(() => {
    if (value !== undefined) instance.current?.setValue(value, false);
  }, [value]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setStatus(status);
  }, [status]);
  const px = (n: number | undefined) => (n === undefined ? undefined : `${n}px`);
  const vars = {
    '--mk-otp-accent': accentColor,
    '--mk-otp-ink': inkColor,
    '--mk-otp-slot': slotColor,
    '--mk-otp-digit': digitColor,
    '--mk-otp-danger': dangerColor,
    '--mk-otp-size': px(slotSize),
    '--mk-otp-gap': px(gap),
    '--mk-otp-radius': px(radius),
  } as CSSProperties;
  return (
    <div {...props} ref={ref} className={['mk-input-otp', className].filter(Boolean).join(' ')} style={{ ...vars, ...style }}>
      <span data-mk-otp-slots aria-hidden="true" />
      <input
        data-mk-otp-input
        type="text"
        aria-label={ariaLabel ?? label ?? 'Código de un solo uso'}
        name={name}
        defaultValue={value ?? defaultValue ?? ''}
        disabled={disabled}
        required={required}
        aria-invalid={invalid || undefined}
      />
    </div>
  );
}
