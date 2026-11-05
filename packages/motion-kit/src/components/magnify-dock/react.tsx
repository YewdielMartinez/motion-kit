'use client';

import { useRef, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createMagnifyDock, type MagnifyDockInstance, type MagnifyDockItem, type MagnifyDockOptions, type MagnifyDockSelectDetail } from './engine';

export interface MagnifyDockReactItem extends Omit<MagnifyDockItem, 'icon'> {
  /** A Material Symbols name ('folder') or any node (an <svg>, an <img>). */
  icon?: ReactNode;
}

export interface MagnifyDockProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect' | 'children'>,
    Omit<MagnifyDockOptions, 'items' | 'open' | 'onSelect'> {
  items?: MagnifyDockReactItem[];
  /** Open items (synced when it changes). Without it the dock keeps its own, starting from defaultOpen. */
  open?: string[];
  defaultOpen?: string[];
  onSelect?: (detail: MagnifyDockSelectDetail) => void;
  /** Shelf corner radius in px (--mk-magnify-dock-radius, 24). */
  radius?: number;
  /** Shelf colour (--mk-magnify-dock-panel). */
  panelColor?: string;
  /** Shelf ring and divider colour (--mk-magnify-dock-border). */
  borderColor?: string;
  /** Default tile background (--mk-magnify-dock-tile). */
  tileColor?: string;
  /** Glyph colour (--mk-magnify-dock-icon). */
  iconColor?: string;
  /** Open dot colour (--mk-magnify-dock-dot). */
  indicatorColor?: string;
  /** Label pill background (--mk-magnify-dock-label). */
  labelColor?: string;
  /** Label text colour (--mk-magnify-dock-label-text). */
  labelTextColor?: string;
  /** Custom items (<button data-label>…</button>); static markup only. Prefer `items`. */
  children?: ReactNode;
}

const px = (value: number | undefined) => (typeof value === 'number' && Number.isFinite(value) ? `${value}px` : undefined);

function Item({ item }: { item: MagnifyDockReactItem }) {
  const tileStyle = { '--mk-magnify-dock-tile': item.tile, '--mk-magnify-dock-icon': item.color } as CSSProperties;
  const glyph =
    typeof item.icon === 'string' ? <span className="mk-icon" aria-hidden="true">{item.icon}</span>
    : item.icon ?? <span data-mk-dock-initial="" aria-hidden="true">{item.label.trim().charAt(0).toUpperCase()}</span>;
  const tile = <span data-mk-dock-tile="" style={tileStyle}>{glyph}</span>;
  if (item.href) {
    return (
      <a href={item.href} data-label={item.label} data-value={item.value} aria-disabled={item.disabled || undefined}>
        {tile}
      </a>
    );
  }
  return (
    <button type="button" data-label={item.label} data-value={item.value} disabled={item.disabled}>
      {tile}
    </button>
  );
}

/**
 * <MagnifyDock items={[{ label: 'Archivos', icon: 'folder' }, { separator: true, label: '' }, …]} onSelect={…} />
 * Sizes and colours are CSS variables (no restart); behaviour options recreate the engine and keep the open items.
 */
export function MagnifyDock({
  items,
  open,
  defaultOpen,
  onSelect,
  position,
  magnification,
  distance,
  baseSize,
  gap,
  panelPadding,
  spring,
  labelPosition,
  label,
  indicator,
  bounce,
  variant,
  openLabel,
  radius,
  panelColor,
  borderColor,
  tileColor,
  iconColor,
  indicatorColor,
  labelColor,
  labelTextColor,
  className,
  style,
  children,
  ...props
}: MagnifyDockProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<MagnifyDockInstance | null>(null);
  const select = useLatest(onSelect);
  const start = useRef<string[]>(open ?? defaultOpen ?? items?.filter((item) => item.open && !item.separator).map((item) => item.value ?? item.label) ?? []);
  const itemsKey = JSON.stringify(items?.map(({ icon, ...rest }) => ({ ...rest, icon: typeof icon === 'string' ? icon : Boolean(icon) })) ?? null);
  const openKey = open ? JSON.stringify(open) : null;

  useIsomorphicLayoutEffect(() => {
    const created = createMagnifyDock(ref.current, {
      position,
      magnification,
      distance,
      spring,
      labelPosition,
      label,
      indicator,
      bounce,
      variant,
      openLabel,
      open: open ?? start.current,
      onSelect: (detail) => select.current?.(detail),
    });
    instance.current = created;
    return () => {
      start.current = created.open;
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position, magnification, distance, spring, labelPosition, label, indicator, bounce, variant, openLabel, itemsKey]);

  useIsomorphicLayoutEffect(() => {
    const dock = instance.current;
    if (!open || !dock) return;
    const now = dock.open;
    for (const value of now) if (!open.includes(value)) dock.setOpen(value, false);
    for (const value of open) if (!now.includes(value)) dock.setOpen(value, true);
  }, [openKey]);

  // Sizes changed by props: the engine measures again on its ResizeObserver; refresh covers same-size swaps.
  useIsomorphicLayoutEffect(() => {
    instance.current?.refresh();
  }, [baseSize, gap, panelPadding]);

  const vars = {
    '--mk-magnify-dock-size': px(baseSize),
    '--mk-magnify-dock-gap': px(gap),
    '--mk-magnify-dock-padding': px(panelPadding),
    '--mk-magnify-dock-radius': px(radius),
    '--mk-magnify-dock-panel': panelColor,
    '--mk-magnify-dock-border': borderColor,
    '--mk-magnify-dock-tile': tileColor,
    '--mk-magnify-dock-icon': iconColor,
    '--mk-magnify-dock-dot': indicatorColor,
    '--mk-magnify-dock-label': labelColor,
    '--mk-magnify-dock-label-text': labelTextColor,
  } as CSSProperties;

  return (
    <div {...props} ref={ref} className={['mk-magnify-dock', className].filter(Boolean).join(' ')} style={{ ...vars, ...style }}>
      {items
        ? items.map((item, i) => (item.separator ? <span key={`separator-${i}`} data-mk-dock-separator="" /> : <Item key={item.value ?? item.label} item={item} />))
        : children}
    </div>
  );
}
