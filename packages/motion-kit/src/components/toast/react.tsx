'use client';

import { useRef } from 'react';
import { useIsomorphicLayoutEffect } from '../../react/use-recipe';
import { createToaster, type ToasterLabels } from './engine';

export interface ToasterProps {
  labels?: ToasterLabels;
}

/** Stepbro's toast deck. Mount once near the root; show toasts with `toast()`. */
export function Toaster({ labels }: ToasterProps) {
  const ref = useRef<HTMLDivElement>(null);
  const dismiss = labels?.dismiss;
  useIsomorphicLayoutEffect(() => {
    const toaster = createToaster(ref.current, { labels: { dismiss } });
    return () => toaster.destroy();
  }, [dismiss]);
  return <div ref={ref} className="mk-toaster" />;
}

export { toast, dismissToast, clearToasts, type ToastOptions, type ToastTone, type ToastAction } from './store';
