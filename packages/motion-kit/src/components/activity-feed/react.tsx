'use client';

import { useRef, type CSSProperties, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect } from '../../react/use-recipe';
import { createActivityFeed, type ActivityFeedOptions } from './engine';

export interface ActivityFeedProps extends ActivityFeedOptions {
  className?: string;
  style?: CSSProperties;
  unstyled?: boolean;
  children?: ReactNode;
}

export function ActivityFeed({ className, style, unstyled, children, ...options }: ActivityFeedProps) {
  const ref = useRef<HTMLDivElement>(null);
  useIsomorphicLayoutEffect(() => {
    const instance = createActivityFeed(ref.current, options);
    return () => instance.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const classes = [unstyled ? null : 'mk-activity-feed', className].filter(Boolean).join(' ');
  return (
    <div ref={ref} className={classes || undefined} style={style}>
      {children}
    </div>
  );
}
