'use client';
import { useRef, type InputHTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createPasswordStrength, type PasswordStrengthOptions } from './engine';

export interface PasswordStrengthProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'>, Omit<PasswordStrengthOptions, 'onChange'> {
  onStrength?: PasswordStrengthOptions['onChange'];
  /** The text of the field as it changes. */
  onValueChange?: (value: string) => void;
}

/** <PasswordStrength name="password" aria-label="Contraseña" requireScore={3} onStrength={setResult} />. The field stays uncontrolled. */
export function PasswordStrength({ minLength, score, requireScore, labels, onStrength, onValueChange, className, ...props }: PasswordStrengthProps) {
  const ref = useRef<HTMLDivElement>(null);
  const strength = useLatest(onStrength);
  const value = useLatest(onValueChange);
  const scorer = useLatest(score);
  const custom = score !== undefined;
  const key = JSON.stringify(labels ?? {});
  useIsomorphicLayoutEffect(() => {
    const instance = createPasswordStrength(ref.current, {
      minLength,
      requireScore,
      labels,
      score: custom ? (text) => scorer.current!(text) : undefined,
      onChange: (result) => strength.current?.(result),
    });
    return () => instance.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minLength, requireScore, key, custom]);
  return (
    <div ref={ref} className={['mk-password-strength', className].filter(Boolean).join(' ')}>
      <input autoComplete="new-password" aria-label="Contraseña" {...props} type="password" onInput={(event) => value.current?.(event.currentTarget.value)} />
    </div>
  );
}
