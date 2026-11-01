'use client';
import { useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createToolbar, type ToolbarInstance, type ToolbarOptions } from './engine';

export interface ToolbarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'>, ToolbarOptions {
  instanceRef?: MutableRefObject<ToolbarInstance | null>;
}

/** <Toolbar aria-label="Herramientas" value={tool} onChange={setTool}><button data-mk-tool="lapiz" aria-label="Lápiz">…</button></Toolbar> */
export function Toolbar({ value, orientation, tips, onChange, instanceRef, className, children, ...props }: ToolbarProps) {
  const ref = useRef<HTMLDivElement>(null);
  const changed = useLatest(onChange);
  const instance = useRef<ToolbarInstance | null>(null);
  useIsomorphicLayoutEffect(() => {
    const created = createToolbar(ref.current, { value, orientation, tips, onChange: (next) => changed.current?.(next) });
    instance.current = created;
    if (instanceRef) instanceRef.current = created;
    return () => {
      created.destroy();
      instance.current = null;
      if (instanceRef) instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orientation, tips]);
  useIsomorphicLayoutEffect(() => {
    if (value !== undefined && instance.current && instance.current.value !== value) instance.current.setValue(value);
  }, [value]);
  return (
    <div {...props} ref={ref} className={['mk-toolbar', className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}
