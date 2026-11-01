'use client';
import { useRef, type HTMLAttributes, type Ref } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createHandwritingText, type HandwritingTextInstance, type HandwritingTextOptions } from './engine';

export interface HandwritingTextProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'dangerouslySetInnerHTML' | 'onComplete'>, HandwritingTextOptions { instanceRef?: Ref<HandwritingTextInstance>; }
export function HandwritingText({ text = 'make it move.', duration, autoplay, onComplete, instanceRef, className, ...props }: HandwritingTextProps) {
  const { children: _children, dangerouslySetInnerHTML: _html, ...safe } = props as HTMLAttributes<HTMLSpanElement>;
  const root = useRef<HTMLSpanElement>(null);
  const instance = useRef<HandwritingTextInstance | null>(null);
  const latest = useLatest({ text, onComplete });
  useIsomorphicLayoutEffect(() => {
    const created = createHandwritingText(root.current, { text: latest.current.text, duration, autoplay, onComplete: () => latest.current.onComplete?.() });
    instance.current = created;
    return () => { created.destroy(); instance.current = null; };
  }, [duration, autoplay]);
  useIsomorphicLayoutEffect(() => { instance.current?.setText(text, autoplay !== false); }, [text, autoplay]);
  useIsomorphicLayoutEffect(() => {
    if (typeof instanceRef === 'function') instanceRef(instance.current); else if (instanceRef) instanceRef.current = instance.current;
    return () => { if (typeof instanceRef === 'function') instanceRef(null); else if (instanceRef) instanceRef.current = null; };
  }, [instanceRef, duration, autoplay]);
  return <span {...safe} ref={root} role="img" aria-label={text} className={['mk-handwriting-text', className].filter(Boolean).join(' ')} />;
}
