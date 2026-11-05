'use client';

import { createElement, useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect } from '../../react/use-recipe';
import { createFadeContent, type FadeContentInstance, type FadeContentOptions } from './engine';

export interface FadeContentProps extends HTMLAttributes<HTMLElement>, FadeContentOptions {
  /** Element to render (default 'div'). */
  as?: 'div' | 'section' | 'article' | 'header' | 'footer' | 'main' | 'aside' | 'ul' | 'ol';
  unstyled?: boolean;
  /** The live engine: play(), reset(). */
  instanceRef?: MutableRefObject<FadeContentInstance | null>;
}

/**
 * <FadeContent blur={12} rise={16} stagger={60}><p data-mk-fade-item>…</p></FadeContent>.
 * Changing an option starts the entrance again with the new values.
 */
export function FadeContent({
  as = 'div',
  blur,
  duration,
  delay,
  threshold,
  initialOpacity,
  rise,
  stagger,
  eachChild,
  once,
  ease,
  trigger,
  scrollRoot,
  rootMargin,
  unstyled,
  instanceRef,
  className,
  children,
  ...props
}: FadeContentProps) {
  const ref = useRef<HTMLElement>(null);
  const rootKey = typeof scrollRoot === 'string' || !scrollRoot ? scrollRoot : 'element';
  const scrollTarget = useRef(scrollRoot);
  scrollTarget.current = scrollRoot;
  useIsomorphicLayoutEffect(() => {
    const created = createFadeContent(ref.current, { blur, duration, delay, threshold, initialOpacity, rise, stagger, eachChild, once, ease, trigger, scrollRoot: scrollTarget.current, rootMargin });
    if (instanceRef) instanceRef.current = created;
    return () => {
      created.destroy();
      if (instanceRef) instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blur, duration, delay, threshold, initialOpacity, rise, stagger, eachChild, once, ease, trigger, rootKey, rootMargin]);
  const classes = [unstyled ? null : 'mk-fade-content', className].filter(Boolean).join(' ');
  return createElement(as, { ...props, ref, className: classes || undefined }, children);
}
