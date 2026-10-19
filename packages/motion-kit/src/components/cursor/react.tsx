'use client';

import { useRef } from 'react';
import { useIsomorphicLayoutEffect } from '../../react/use-recipe';
import { createCursor, type CursorOptions, type CursorVariant } from './engine';

export interface CursorProps {
  /** 'chip' (Dousan, default) or 'dot' (Siena). */
  variant?: CursorVariant;
  /** dot: the word when nothing under the pointer gives one. */
  text?: string;
  arrows?: CursorOptions['arrows'];
  /** CSS selector of the zone (dot: default the parent). */
  zone?: string;
  className?: string;
}

/** Put <Cursor /> once in the layout (chip), or inside the zone (dot). */
export function Cursor({ variant = 'chip', text, arrows, zone, className }: CursorProps) {
  const ref = useRef<HTMLDivElement>(null);
  useIsomorphicLayoutEffect(() => {
    const cursor = createCursor(ref.current, { variant, text, arrows, zone: zone ? document.querySelector(zone) : undefined });
    return () => cursor.destroy();
  }, [variant, text, arrows, zone]);
  return <div ref={ref} className={className} />;
}
