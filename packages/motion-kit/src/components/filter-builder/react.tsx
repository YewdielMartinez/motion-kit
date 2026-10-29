'use client';

import { useRef, type CSSProperties, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect } from '../../react/use-recipe';
import { createFilterBuilder, type FilterBuilderOptions } from './engine';

export interface FilterBuilderProps extends FilterBuilderOptions {
  className?: string;
  style?: CSSProperties;
  unstyled?: boolean;
  children?: ReactNode;
}

export function FilterBuilder({ className, style, unstyled, children, ...options }: FilterBuilderProps) {
  const ref = useRef<HTMLDivElement>(null);
  useIsomorphicLayoutEffect(() => {
    const instance = createFilterBuilder(ref.current, options);
    return () => instance.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const classes = [unstyled ? null : 'mk-filter-builder', className].filter(Boolean).join(' ');
  return (
    <div ref={ref} className={classes || undefined} style={style}>
      {children}
    </div>
  );
}
