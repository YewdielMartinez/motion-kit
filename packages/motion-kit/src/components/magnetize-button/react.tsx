'use client';
import { useRef, type ButtonHTMLAttributes, type Ref } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createMagnetizeButton, type MagnetizeButtonInstance, type MagnetizeButtonOptions } from './engine';

export interface MagnetizeButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'dangerouslySetInnerHTML'>, MagnetizeButtonOptions { instanceRef?: Ref<MagnetizeButtonInstance>; }
export function MagnetizeButton({ label = 'Reunir ideas', count, reach, onAction, instanceRef, type = 'button', className, ...props }: MagnetizeButtonProps) {
  const { children: _children, dangerouslySetInnerHTML: _html, ...safe } = props as ButtonHTMLAttributes<HTMLButtonElement>;
  const root = useRef<HTMLButtonElement>(null);
  const instance = useRef<MagnetizeButtonInstance | null>(null);
  const action = useLatest(onAction);
  useIsomorphicLayoutEffect(() => {
    const created = createMagnetizeButton(root.current, { label, count, reach, onAction: () => action.current?.() });
    instance.current = created;
    return () => { created.destroy(); instance.current = null; };
  }, [label, count, reach]);
  useIsomorphicLayoutEffect(() => {
    if (typeof instanceRef === 'function') instanceRef(instance.current); else if (instanceRef) instanceRef.current = instance.current;
    return () => { if (typeof instanceRef === 'function') instanceRef(null); else if (instanceRef) instanceRef.current = null; };
  }, [instanceRef, label, count, reach]);
  return <button {...safe} type={type} ref={root} className={['mk-magnetize-button', className].filter(Boolean).join(' ')} />;
}
