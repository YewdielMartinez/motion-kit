'use client';

import { useEffect, useRef, type CSSProperties, type HTMLAttributes, type MutableRefObject, type ReactNode, type RefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createAmbientBar, type AmbientBarInstance, type AmbientBarItem, type AmbientBarOptions, type AmbientBarScroller, type AmbientBarSource } from './engine';

export interface AmbientBarReactItem extends Omit<AmbientBarItem, 'icon'> {
  /** A Material Symbols name, or any node. */
  icon?: ReactNode;
}

export interface AmbientBarProps
  extends Omit<HTMLAttributes<HTMLElement>, 'onChange' | 'defaultValue'>,
    Omit<AmbientBarOptions, 'items' | 'source' | 'scroller' | 'label'> {
  items: AmbientBarReactItem[];
  /** Image, video or canvas: the element, a ref to it, or a selector. */
  source?: AmbientBarSource | RefObject<HTMLImageElement | HTMLVideoElement | HTMLCanvasElement | null>;
  /** What hideOnScroll watches: an element, a ref, a selector or the window (default). */
  scroller?: AmbientBarScroller | RefObject<HTMLElement | null>;
  /** Accessible name. */
  label?: string;
  /** Leave the kit's styles out (bring your own). */
  unstyled?: boolean;
  instanceRef?: MutableRefObject<AmbientBarInstance | null>;
}

const keyOf = (item: AmbientBarReactItem, at: number) => item.value ?? (item.label || String(at));
const resolve = <T,>(target: T | RefObject<T>): T | null => (target && typeof target === 'object' && 'current' in target ? target.current : (target as T));

/**
 * <AmbientBar mode="tabs" items={[{ value: 'inicio', label: 'Inicio', icon: 'home' }]} value={tab} onChange={setTab} />
 * Items with href render links (aria-current); without, buttons. The rim needs nothing else: `source` only adds a glow.
 */
export function AmbientBar({
  // Without items (plain JS, a list still loading) it renders an empty nav instead of throwing.
  items = [],
  value,
  defaultValue,
  onChange,
  source,
  sampleRate,
  intensity,
  rim,
  blur,
  position = 'absolute',
  hideOnScroll,
  scroller,
  mode = 'nav',
  label,
  entrance,
  barColor,
  pillColor,
  textColor,
  activeTextColor,
  badgeColor,
  badgeTextColor,
  unstyled,
  instanceRef,
  className,
  style,
  ...props
}: AmbientBarProps) {
  const ref = useRef<HTMLElement>(null);
  const instance = useRef<AmbientBarInstance | null>(null);
  const changed = useLatest(onChange);
  // The server's markup and the first client render agree on the chosen tab; the engine owns it from there.
  const first = useRef(value ?? defaultValue ?? keyOf(items.find((item) => !item.disabled) ?? items[0] ?? { label: '' }, 0)).current;
  const kept = useRef<string | undefined>(undefined);
  const entered = useRef(false);
  const tabs = mode === 'tabs';
  const itemsKey = JSON.stringify(items.map(({ icon, badge, ...rest }) => ({ ...rest, icon: typeof icon === 'string' ? icon : Boolean(icon) })));
  const engineKey = JSON.stringify([itemsKey, mode, label, position, hideOnScroll, sampleRate, entrance]);

  useIsomorphicLayoutEffect(() => {
    const created = createAmbientBar(ref.current, {
      items: items.map((item, at) => ({ ...item, value: keyOf(item, at), icon: undefined })),
      value: kept.current ?? value ?? first,
      sampleRate,
      position,
      hideOnScroll,
      mode,
      label,
      entrance: !entered.current && entrance !== false,
      onChange: (next, item) => changed.current?.(next, item),
    });
    entered.current = true;
    instance.current = created;
    if (instanceRef) instanceRef.current = created;
    return () => {
      kept.current = created.value;
      created.destroy();
      instance.current = null;
      if (instanceRef) instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engineKey]);

  // Passive effects run after every ref of the tree is set, so a sibling's ref is there.
  useEffect(() => {
    instance.current?.setSource(resolve<AmbientBarSource>(source as AmbientBarSource));
  }, [source, engineKey]);
  useEffect(() => {
    const target = resolve<AmbientBarScroller>(scroller as AmbientBarScroller);
    if (target) instance.current?.setScroller(target);
  }, [scroller, engineKey]);

  useIsomorphicLayoutEffect(() => {
    if (value !== undefined && instance.current && instance.current.value !== value) instance.current.select(value);
  }, [value]);
  const badgesKey = JSON.stringify(items.map((item) => item.badge ?? null));
  useIsomorphicLayoutEffect(() => {
    items.forEach((item, at) => instance.current?.setBadge(keyOf(item, at), item.badge ?? null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [badgesKey]);

  // Sizes and colours as custom properties, so React owns them (the engine's copies are for HTML).
  const vars: Record<string, string> = {};
  if (Number.isFinite(intensity)) vars['--mk-ambient-bar-intensity'] = String(intensity);
  if (Number.isFinite(rim)) vars['--mk-ambient-bar-rim'] = `${rim}px`;
  if (Number.isFinite(blur)) vars['--mk-ambient-bar-blur'] = `${blur}px`;
  if (barColor) vars['--mk-ambient-bar-tint'] = barColor;
  if (pillColor) vars['--mk-ambient-bar-pill'] = pillColor;
  if (textColor) vars['--mk-ambient-bar-text'] = textColor;
  if (activeTextColor) vars['--mk-ambient-bar-active-text'] = activeTextColor;
  if (badgeColor) vars['--mk-ambient-bar-badge'] = badgeColor;
  if (badgeTextColor) vars['--mk-ambient-bar-badge-text'] = badgeTextColor;

  const children = items.map((item, at) => {
    const key = keyOf(item, at);
    const on = key === first;
    const inner = (
      <>
        {item.avatar ? (
          <img data-mk-ambient-avatar="" src={item.avatar} alt="" />
        ) : typeof item.icon === 'string' ? (
          <span className="mk-icon" aria-hidden="true">{item.icon}</span>
        ) : (
          item.icon ?? null
        )}
        <span data-mk-ambient-label="">{item.label}</span>
      </>
    );
    return item.href && !tabs ? (
      <a key={key} href={item.href} aria-disabled={item.disabled || undefined} aria-current={on ? 'page' : undefined}>
        {inner}
      </a>
    ) : (
      <button key={key} type="button" disabled={item.disabled} role={tabs ? 'tab' : undefined} aria-selected={tabs ? on : undefined} aria-current={!tabs && on ? 'true' : undefined}>
        {inner}
      </button>
    );
  });
  const shared = {
    ...props,
    'data-mk-position': position,
    className: [unstyled ? null : 'mk-ambient-bar', className].filter(Boolean).join(' ') || undefined,
    style: { ...vars, ...style } as CSSProperties,
  };
  return tabs ? (
    <div {...shared} ref={ref as MutableRefObject<HTMLDivElement | null>} role="tablist">
      {children}
    </div>
  ) : (
    <nav {...shared} ref={ref}>
      {children}
    </nav>
  );
}
