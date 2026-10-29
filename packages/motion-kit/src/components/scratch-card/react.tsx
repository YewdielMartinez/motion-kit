'use client';
import { useRef, type HTMLAttributes, type MutableRefObject, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createScratchCard, type ScratchCardInstance, type ScratchCardOptions } from './engine';

export interface ScratchCardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onProgress'>, ScratchCardOptions {
  /** What the cover hides. */
  children?: ReactNode;
  instanceRef?: MutableRefObject<ScratchCardInstance | null>;
}

/** <ScratchCard onReveal={claim}><Coupon code="OTOÑO25" /></ScratchCard>. */
export function ScratchCard({ threshold, brush, coverLabel, revealLabel, revealedLabel, celebrate, onProgress, onReveal, instanceRef, className, children, ...props }: ScratchCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const progress = useLatest(onProgress);
  const reveal = useLatest(onReveal);
  useIsomorphicLayoutEffect(() => {
    const created = createScratchCard(ref.current, {
      threshold,
      brush,
      coverLabel,
      revealLabel,
      revealedLabel,
      celebrate,
      onProgress: (value) => progress.current?.(value),
      onReveal: () => reveal.current?.(),
    });
    if (instanceRef) instanceRef.current = created;
    return () => {
      created.destroy();
      if (instanceRef) instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threshold, brush, coverLabel, revealLabel, revealedLabel, celebrate]);
  return (
    <div {...props} ref={ref} className={['mk-scratch-card', className].filter(Boolean).join(' ')}>
      <div data-mk-scratch-content="">{children}</div>
    </div>
  );
}
