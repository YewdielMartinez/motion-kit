'use client';
import { useRef, type DialogHTMLAttributes } from 'react';
import { useRecipe } from '../../react/use-recipe';
import { createTrailer, type TrailerOptions } from './engine';

export interface TrailerProps extends Omit<DialogHTMLAttributes<HTMLDialogElement>, 'open' | 'onClose'> {
  options?: TrailerOptions;
}
/** Consumer supplies <video>, optional controls and tracks; no remote media is injected. */
export function Trailer({ options, className, children, ...props }: TrailerProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useRecipe(ref, createTrailer, options);
  return <dialog {...props} ref={ref} className={['mk-trailer', className].filter(Boolean).join(' ')}>{children}</dialog>;
}

export { useTrailer } from '../../react/use-trailer';
