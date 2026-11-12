'use client';

import { useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createBranchNav, type BranchNavInstance, type BranchNavOptions } from './engine';

export interface BranchNavProps extends Omit<HTMLAttributes<HTMLElement>, 'onSelect' | 'onToggle' | 'color' | 'children' | 'dangerouslySetInnerHTML'>, BranchNavOptions {
  unstyled?: boolean;
  /** The live engine: select(), toggle(), active, open. */
  instanceRef?: MutableRefObject<BranchNavInstance | null>;
}

/**
 * <BranchNav items={sections} defaultActive="install" onSelect={(value) => go(value)} />.
 * Visual props and timings update in place; new items keep what is open and active.
 */
export function BranchNav({
  items,
  defaultOpen,
  defaultActive,
  onSelect,
  onToggle,
  color,
  accentColor,
  lineColor,
  width,
  minWidth,
  maxWidth,
  rowHeight,
  indent,
  trunk,
  radius,
  lineWidth,
  fontSize,
  drawDuration,
  foldDuration,
  label,
  emptyText,
  unstyled,
  instanceRef,
  className,
  ...props
}: BranchNavProps) {
  const ref = useRef<HTMLElement>(null);
  const instance = useRef<BranchNavInstance | null>(null);
  const selected = useLatest(onSelect);
  const toggled = useLatest(onToggle);
  const live = { color, accentColor, lineColor, width, minWidth, maxWidth, rowHeight, indent, trunk, radius, lineWidth, fontSize, drawDuration, foldDuration };
  const latest = useLatest(live);
  /** What was open and active when the engine was last recreated. */
  const kept = useRef<{ active?: string; open?: number[] }>({});
  const itemsKey = JSON.stringify(items ?? null);
  const defaultsKey = JSON.stringify([defaultOpen ?? null, defaultActive ?? null]);
  const lastDefaults = useRef(defaultsKey);

  useIsomorphicLayoutEffect(() => {
    if (lastDefaults.current !== defaultsKey) {
      lastDefaults.current = defaultsKey;
      kept.current = {};
    }
    const created = createBranchNav(ref.current, {
      ...latest.current,
      items,
      defaultOpen: kept.current.open ? (kept.current.open.length ? kept.current.open : [-1]) : defaultOpen,
      defaultActive: kept.current.active ?? defaultActive,
      label,
      emptyText,
      onSelect: (value, item) => selected.current?.(value, item),
      onToggle: (index, open) => toggled.current?.(index, open),
    });
    instance.current = created;
    if (instanceRef) instanceRef.current = created;
    return () => {
      kept.current = { active: created.active, open: created.open };
      created.destroy();
      instance.current = null;
      if (instanceRef) instanceRef.current = null;
    };
    // The engine owns its markup; items are compared by value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsKey, defaultsKey, label, emptyText]);

  useIsomorphicLayoutEffect(() => {
    instance.current?.update(live);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [color, accentColor, lineColor, width, minWidth, maxWidth, rowHeight, indent, trunk, radius, lineWidth, fontSize, drawDuration, foldDuration]);

  const classes = [unstyled ? null : 'mk-branch-nav', className].filter(Boolean).join(' ');
  return <nav {...props} ref={ref} className={classes || undefined} />;
}
