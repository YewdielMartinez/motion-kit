'use client';
import { useRef, type ButtonHTMLAttributes, type Ref } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createParticleButton, type ParticleButtonInstance, type ParticleButtonOptions } from './engine';

export interface ParticleButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'dangerouslySetInnerHTML'>, ParticleButtonOptions { instanceRef?: Ref<ParticleButtonInstance>; }
export function ParticleButton({ label = 'Celebrar', count, distance, onAction, instanceRef, type = 'button', className, ...props }: ParticleButtonProps) {
  const { children: _children, dangerouslySetInnerHTML: _html, ...safe } = props as ButtonHTMLAttributes<HTMLButtonElement>;
  const root = useRef<HTMLButtonElement>(null);
  const instance = useRef<ParticleButtonInstance | null>(null);
  const action = useLatest(onAction);
  useIsomorphicLayoutEffect(() => {
    const created = createParticleButton(root.current, { label, count, distance, onAction: () => action.current?.() });
    instance.current = created;
    return () => { created.destroy(); instance.current = null; };
  }, [label, count, distance]);
  useIsomorphicLayoutEffect(() => {
    if (typeof instanceRef === 'function') instanceRef(instance.current); else if (instanceRef) instanceRef.current = instance.current;
    return () => { if (typeof instanceRef === 'function') instanceRef(null); else if (instanceRef) instanceRef.current = null; };
  }, [instanceRef, label, count, distance]);
  return <button {...safe} type={type} ref={root} className={['mk-particle-button', className].filter(Boolean).join(' ')} />;
}
