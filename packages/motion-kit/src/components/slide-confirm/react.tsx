'use client';

import { useRef, type CSSProperties, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createSlideConfirm, type SlideConfirmInstance, type SlideConfirmOptions } from './engine';

type Drawn = 'height' | 'trackColor' | 'fillColor' | 'thumbColor' | 'iconColor' | 'successColor' | 'errorColor';

export interface SlideConfirmProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>, Omit<SlideConfirmOptions, Drawn> {
  /** Track height (number = px). */
  height?: number | string;
  trackColor?: string;
  fillColor?: string;
  thumbColor?: string;
  iconColor?: string;
  successColor?: string;
  errorColor?: string;
  instanceRef?: MutableRefObject<SlideConfirmInstance | null>;
}

const px = (value: number | string | undefined) => (typeof value === 'number' ? `${value}px` : value);

/**
 * <SlideConfirm label="Desliza para pagar" onConfirm={() => pay(order)} />: drag the thumb to the end to confirm.
 * A promise from onConfirm shows the loading state; resolved = success, rejected = error and reset.
 */
export function SlideConfirm({
  label,
  loadingLabel,
  successLabel,
  errorLabel,
  threshold,
  onConfirm,
  resetAfter,
  errorDuration,
  burst,
  disabled,
  name,
  hint,
  onStateChange,
  height,
  trackColor,
  fillColor,
  thumbColor,
  iconColor,
  successColor,
  errorColor,
  instanceRef,
  className,
  style,
  ...props
}: SlideConfirmProps) {
  const ref = useRef<HTMLDivElement>(null);
  const confirm = useLatest(onConfirm);
  const stateChange = useLatest(onStateChange);
  useIsomorphicLayoutEffect(() => {
    const created = createSlideConfirm(ref.current, {
      label,
      loadingLabel,
      successLabel,
      errorLabel,
      threshold,
      resetAfter,
      errorDuration,
      burst,
      disabled,
      name,
      hint,
      onConfirm: () => confirm.current?.(),
      onStateChange: (state) => stateChange.current?.(state),
    });
    if (instanceRef) instanceRef.current = created;
    return () => {
      created.destroy();
      if (instanceRef) instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label, loadingLabel, successLabel, errorLabel, threshold, resetAfter, errorDuration, burst, disabled, name, hint]);
  const vars: Record<string, string | undefined> = {
    '--mk-slide-height': px(height),
    '--mk-slide-track': trackColor,
    '--mk-slide-fill': fillColor,
    '--mk-slide-thumb': thumbColor,
    '--mk-slide-icon': iconColor,
    '--mk-slide-success': successColor,
    '--mk-slide-error': errorColor,
  };
  const drawn = Object.fromEntries(Object.entries(vars).filter(([, v]) => v !== undefined && v !== ''));
  return <div {...props} ref={ref} className={['mk-slide-confirm', className].filter(Boolean).join(' ')} style={{ ...drawn, ...style } as CSSProperties} />;
}
