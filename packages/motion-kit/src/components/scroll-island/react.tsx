'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createScrollIsland, type ScrollIslandOptions } from './engine';

export interface ScrollIslandProps extends HTMLAttributes<HTMLDivElement>, ScrollIslandOptions {}

/**
 * <ScrollIsland style={{ height: 400, overflow: 'auto' }}>…</ScrollIsland> scrolls its children with the island;
 * <ScrollIsland page /> puts it on the page (it renders nothing of its own then).
 */
export function ScrollIsland({ sections, reach, idle, persistent, page, onSection, className, children, ...props }: ScrollIslandProps) {
  const ref = useRef<HTMLDivElement>(null);
  const section = useLatest(onSection);
  useIsomorphicLayoutEffect(() => {
    const created = createScrollIsland(page ? document.documentElement : ref.current, { sections, reach, idle, persistent, page, onSection: (name) => section.current?.(name) });
    return () => created.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sections, reach, idle, persistent, page]);
  if (page) return null;
  return (
    <div {...props} ref={ref} className={['mk-scroll-island', className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}
