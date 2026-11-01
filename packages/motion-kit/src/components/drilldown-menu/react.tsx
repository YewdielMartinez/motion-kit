'use client';

import { forwardRef, useImperativeHandle, useReducer, useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createDrilldownMenu, type DrilldownMenuInstance, type DrilldownMenuItem, type DrilldownMenuOptions } from './engine';

export interface DrilldownMenuProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'dangerouslySetInnerHTML' | 'onSelect'>, Omit<DrilldownMenuOptions, 'items' | 'path'> {
  items: DrilldownMenuItem[];
  /** Controlled branch path; pair with onPathChange. */
  path?: string[];
  /** Initial branch path when uncontrolled. */
  defaultPath?: string[];
}

export type DrilldownMenuHandle = Pick<DrilldownMenuInstance, 'open' | 'back' | 'root' | 'reset' | 'setPath' | 'focusItem'>;

/** Data-driven hierarchical actions with controlled or internal navigation. */
export const DrilldownMenu = forwardRef<DrilldownMenuHandle, DrilldownMenuProps>(function DrilldownMenu(
  { items, path, defaultPath, label, backLabel, emptyText, onSelect, onPathChange, className, ...props },
  handle,
) {
  const { children: _children, dangerouslySetInnerHTML: _html, ...rootProps } = props as HTMLAttributes<HTMLDivElement>;
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<DrilldownMenuInstance | null>(null);
  const select = useLatest(onSelect);
  const changed = useLatest(onPathChange);
  const controlled = useLatest(path);
  const [, refresh] = useReducer((value: number) => value + 1, 0);
  useImperativeHandle(handle, () => ({
    open: (id) => instance.current?.open(id) ?? false,
    back: () => instance.current?.back() ?? false,
    root: () => instance.current?.root(),
    reset: () => instance.current?.reset(),
    setPath: (next, notify) => {
      instance.current?.setPath(next, notify);
      // Silent engine synchronization does not invoke onPathChange. Controlled
      // refs must still reconcile with the parent's current path on a render.
      if (controlled.current !== undefined) refresh();
    },
    focusItem: (id) => instance.current?.focusItem(id),
  }), []);
  const itemsKey = JSON.stringify(items);
  useIsomorphicLayoutEffect(() => {
    const created = createDrilldownMenu(ref.current, {
      items,
      path: path ?? defaultPath,
      label,
      backLabel,
      emptyText,
      onSelect: (item, selectedPath) => select.current?.(item, selectedPath),
      onPathChange: (next) => {
        changed.current?.(next);
        // Also render if a controlled parent declines the navigation request.
        if (controlled.current !== undefined) refresh();
      },
    });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // The engine owns its DOM for this mount; subsequent props update it below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useIsomorphicLayoutEffect(() => {
    // Controlled data and its path are one external model. Applying the path in
    // this update avoids repairing a stale level against replacement items.
    instance.current?.update({ items, label, backLabel, emptyText, ...(path !== undefined ? { path } : {}) });
    // JSON keys also catch edited data without forcing redraws on equal arrays.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsKey, label, backLabel, emptyText]);
  useIsomorphicLayoutEffect(() => {
    if (path !== undefined) instance.current?.setPath(path);
  });
  return <div {...rootProps} ref={ref} className={['mk-drilldown-menu', className].filter(Boolean).join(' ')} />;
});
