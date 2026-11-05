'use client';

import { useRef, type CSSProperties, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect } from '../../react/use-recipe';
import { createMagnifyDock, type MagnifyDockOptions } from './engine';

export interface MagnifyDockProps extends MagnifyDockOptions {
  className?: string;
  style?: CSSProperties;
  unstyled?: boolean;
  children?: ReactNode;
}

export function MagnifyDock({ className, style, unstyled, children, ...options }: MagnifyDockProps) {
  const ref = useRef<HTMLDivElement>(null);
  useIsomorphicLayoutEffect(() => {
    const instance = createMagnifyDock(ref.current, options);
    return () => instance.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const classes = [unstyled ? null : 'mk-magnify-dock', className].filter(Boolean).join(' ');
  return (
    <div ref={ref} className={classes || undefined} style={style}>
      {children}
    </div>
  );
}
