'use client';
import { useRef, type ButtonHTMLAttributes, type Ref } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createBadgeButton, type BadgeButtonInstance, type BadgeButtonOptions } from './engine';

export interface BadgeButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'dangerouslySetInnerHTML' | 'onChange'>, BadgeButtonOptions {
  defaultCount?: number;
  instanceRef?: Ref<BadgeButtonInstance>;
}
export function BadgeButton({ label = 'Guardar', count, defaultCount = 0, step, hideZero, max, onChange, instanceRef, type = 'button', className, ...props }: BadgeButtonProps) {
  const { children: _children, dangerouslySetInnerHTML: _html, ...safe } = props as ButtonHTMLAttributes<HTMLButtonElement>;
  const root = useRef<HTMLButtonElement>(null);
  const instance = useRef<BadgeButtonInstance | null>(null);
  const current = useLatest({ count, onChange });
  const retained = useRef(defaultCount);
  useIsomorphicLayoutEffect(() => {
    let created: BadgeButtonInstance;
    created = createBadgeButton(root.current, {
      label, count: current.current.count ?? retained.current, step, hideZero, max,
      onChange: (next) => { current.current.onChange?.(next); if (current.current.count !== undefined) created.setCount(current.current.count); },
    });
    instance.current = created;
    return () => { retained.current = created.count; created.destroy(); instance.current = null; };
  }, [label, step, hideZero, max]);
  useIsomorphicLayoutEffect(() => { if (count !== undefined) instance.current?.setCount(count); }, [count]);
  useIsomorphicLayoutEffect(() => {
    if (typeof instanceRef === 'function') instanceRef(instance.current); else if (instanceRef) instanceRef.current = instance.current;
    return () => { if (typeof instanceRef === 'function') instanceRef(null); else if (instanceRef) instanceRef.current = null; };
  }, [instanceRef, label, step, hideZero, max]);
  return <button {...safe} type={type} ref={root} className={['mk-badge-button', className].filter(Boolean).join(' ')} />;
}
