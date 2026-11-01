'use client';
import { useRef, type HTMLAttributes, type MutableRefObject, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createOrbitMenu, type OrbitMenuInstance, type OrbitMenuOptions } from './engine';

export interface OrbitMenuItem {
  value: string;
  label: string;
  icon: ReactNode;
}

export interface OrbitMenuProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect' | 'onToggle'>, OrbitMenuOptions {
  items: OrbitMenuItem[];
  /** The middle button's name (default 'Menú'). */
  label?: string;
  instanceRef?: MutableRefObject<OrbitMenuInstance | null>;
}

/** <OrbitMenu label="Acciones" items={[{ value: 'nuevo', label: 'Nuevo', icon: <Plus /> }, …]} onSelect={run} /> */
export function OrbitMenu({ items, label = 'Menú', radius, start, closeOnSelect, onToggle, onSelect, instanceRef, className, ...props }: OrbitMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const toggled = useLatest(onToggle);
  const selected = useLatest(onSelect);
  const keys = items.map((item) => item.value).join('\u0000');
  useIsomorphicLayoutEffect(() => {
    const created = createOrbitMenu(ref.current, { radius, start, closeOnSelect, onToggle: (open) => toggled.current?.(open), onSelect: (value) => selected.current?.(value) });
    if (instanceRef) instanceRef.current = created;
    return () => {
      created.destroy();
      if (instanceRef) instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys, radius, start, closeOnSelect]);
  return (
    <div {...props} ref={ref} className={['mk-orbit-menu', className].filter(Boolean).join(' ')}>
      <button type="button" data-mk-orbit-toggle="" aria-label={label} />
      {items.map((item) => (
        <button key={item.value} type="button" data-mk-orbit-item="" data-mk-value={item.value} aria-label={item.label}>
          {item.icon}
        </button>
      ))}
    </div>
  );
}
