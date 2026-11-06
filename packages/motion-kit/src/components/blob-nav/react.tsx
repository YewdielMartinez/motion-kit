'use client';

import { useRef, type CSSProperties, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createBlobNav, type BlobNavInstance, type BlobNavItem, type BlobNavOptions } from './engine';

export interface BlobNavProps extends Omit<HTMLAttributes<HTMLElement>, 'onChange'>, Omit<BlobNavOptions, 'items' | 'onChange'> {
  items: BlobNavItem[];
  /** Controlled index: the blob leaps to it when it changes. */
  active?: number;
  onChange?: (index: number, item: BlobNavItem) => void;
  /** Leave the kit's styles out (bring your own). */
  unstyled?: boolean;
  instanceRef?: MutableRefObject<BlobNavInstance | null>;
}

/**
 * <BlobNav items={[{ label: 'Inicio', href: '/' }, { label: 'Trabajo', href: '/trabajo' }]} onChange={(i) => …} />
 * Items with href render links (aria-current); without, buttons. mode="tabs" renders tabs (aria-selected).
 */
export function BlobNav({
  // Without items (plain JS, a list still loading) it renders an empty nav instead of throwing.
  items = [],
  active,
  initialActive,
  onChange,
  mode = 'nav',
  label,
  particleCount,
  particleDistances,
  particleR,
  animationTime,
  timeVariance,
  colors,
  blobColor,
  textColor,
  activeTextColor,
  barColor,
  height,
  gooStrength,
  unstyled,
  instanceRef,
  className,
  style,
  ...props
}: BlobNavProps) {
  const ref = useRef<HTMLElement>(null);
  const instance = useRef<BlobNavInstance | null>(null);
  const changed = useLatest(onChange);
  const start = useRef(active ?? initialActive ?? 0);
  const itemsKey = JSON.stringify(items);
  const distancesKey = JSON.stringify(particleDistances ?? null);
  const colorsKey = JSON.stringify(colors ?? null);
  useIsomorphicLayoutEffect(() => {
    const created = createBlobNav(ref.current, {
      items,
      initialActive: active ?? start.current,
      mode,
      label,
      particleCount,
      particleDistances,
      particleR,
      animationTime,
      timeVariance,
      colors,
      gooStrength,
      onChange: (index, item) => changed.current?.(index, item),
    });
    instance.current = created;
    if (instanceRef) instanceRef.current = created;
    return () => {
      start.current = created.index;
      created.destroy();
      instance.current = null;
      if (instanceRef) instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsKey, mode, label, particleCount, distancesKey, particleR, animationTime, timeVariance, colorsKey, gooStrength]);
  useIsomorphicLayoutEffect(() => {
    if (active !== undefined && instance.current && instance.current.index !== active) instance.current.select(active);
  }, [active]);

  // Colours and size as custom properties, so React owns them (the engine's copies are for HTML).
  const vars: Record<string, string> = {};
  if (blobColor) vars['--mk-blob-nav-blob'] = blobColor;
  if (textColor) vars['--mk-blob-nav-text'] = textColor;
  if (activeTextColor) vars['--mk-blob-nav-active-text'] = activeTextColor;
  if (barColor) vars['--mk-blob-nav-bar'] = barColor;
  if (colors?.[0]) vars['--mk-blob-nav-particle'] = colors[0];
  if (Number.isFinite(height)) vars['--mk-blob-nav-height'] = `${height}px`;
  const classes = [unstyled ? null : 'mk-blob-nav', className].filter(Boolean).join(' ') || undefined;
  const children = items.map((item, i) =>
    item.href && mode !== 'tabs' ? (
      <a key={`${i}-${item.label}`} href={item.href}>
        {item.label}
      </a>
    ) : (
      <button key={`${i}-${item.label}`} type="button">
        {item.label}
      </button>
    ),
  );
  const shared = { ...props, className: classes, style: { ...vars, ...style } as CSSProperties };
  return mode === 'tabs' ? (
    <div {...shared} ref={ref as MutableRefObject<HTMLDivElement | null>}>
      {children}
    </div>
  ) : (
    <nav {...shared} ref={ref}>
      {children}
    </nav>
  );
}
