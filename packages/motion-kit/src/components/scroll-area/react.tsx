'use client';

import { useRef, type CSSProperties, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createScrollArea, type ScrollAreaInstance, type ScrollAreaOptions } from './engine';

export interface ScrollAreaProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onScroll'>, Omit<ScrollAreaOptions, 'viewport'> {
  /** Class and style of the element that scrolls (padding, gap, layout of the content). */
  viewportClassName?: string;
  viewportStyle?: CSSProperties;
  unstyled?: boolean;
  instanceRef?: MutableRefObject<ScrollAreaInstance | null>;
}

/**
 * <ScrollArea style={{ height: 320 }} backToTop>…</ScrollArea>: the children scroll in a viewport with the kit's bars.
 */
export function ScrollArea({
  visibility,
  axis,
  idle,
  fade,
  backToTop,
  label,
  focusable,
  decorative,
  onScroll,
  viewportClassName,
  viewportStyle,
  unstyled,
  instanceRef,
  className,
  children,
  ...props
}: ScrollAreaProps) {
  const ref = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const scrolled = useLatest(onScroll);
  useIsomorphicLayoutEffect(() => {
    const instance = createScrollArea(ref.current, {
      visibility,
      axis,
      idle,
      fade,
      backToTop,
      label,
      focusable,
      decorative,
      viewport: viewport.current,
      onScroll: (progress) => scrolled.current?.(progress),
    });
    if (instanceRef) instanceRef.current = instance;
    return () => {
      instance.destroy();
      if (instanceRef) instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibility, axis, idle, fade, backToTop, label, focusable, decorative]);
  const classes = [unstyled ? null : 'mk-scroll-area', className].filter(Boolean).join(' ');
  return (
    <div {...props} ref={ref} className={classes || undefined}>
      <div ref={viewport} data-mk-scroll-viewport="" className={viewportClassName} style={viewportStyle}>
        {children}
      </div>
    </div>
  );
}
