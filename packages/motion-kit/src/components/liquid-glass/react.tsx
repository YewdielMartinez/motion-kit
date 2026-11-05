'use client';

import { createElement, useRef, type HTMLAttributes, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createLiquidGlass, type LiquidGlassInstance, type LiquidGlassOptions } from './engine';

export interface LiquidGlassProps extends Omit<HTMLAttributes<HTMLElement>, 'draggable'>, LiquidGlassOptions {
  /** Element to render (default 'div'; 'button' presses). */
  as?: 'div' | 'span' | 'section' | 'article' | 'aside' | 'nav' | 'header' | 'footer' | 'label' | 'button' | 'a' | 'form';
  /** Shape preset: adds .mk-liquid-glass--<variant>. */
  variant?: 'pill' | 'button' | 'circle' | 'card';
  /** Drop the .mk-liquid-glass class (bring your own styles). */
  unstyled?: boolean;
  /** For as="a". */
  href?: string;
  /** For as="button". */
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  children?: ReactNode;
}

/**
 * <LiquidGlass variant="pill">…</LiquidGlass>, <LiquidGlass as="button" variant="button">Guardar</LiquidGlass>
 * or a lens: <LiquidGlass variant="circle" draggable />. Options change in place.
 */
export function LiquidGlass({
  as = 'div',
  variant,
  unstyled,
  className,
  children,
  thickness,
  bezel,
  ior,
  blur,
  specularOpacity,
  specularSaturation,
  tint,
  tintOpacity,
  surface,
  scale,
  radius,
  lightAngle,
  fallback,
  draggable,
  label,
  onMove,
  ...props
}: LiquidGlassProps) {
  const ref = useRef<HTMLElement>(null);
  const instance = useRef<LiquidGlassInstance | null>(null);
  const move = useLatest(onMove);
  const look = { thickness, bezel, ior, blur, specularOpacity, specularSaturation, tint, tintOpacity, surface, scale, radius, lightAngle, fallback };
  const latest = useLatest(look);
  const key = JSON.stringify(look);
  useIsomorphicLayoutEffect(() => {
    const created = createLiquidGlass(ref.current, { ...latest.current, draggable, label, onMove: (position) => move.current?.(position) });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draggable, label]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setOptions(latest.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const classes = [unstyled ? null : 'mk-liquid-glass', variant && !unstyled ? `mk-liquid-glass--${variant}` : null, className].filter(Boolean).join(' ');
  return createElement(as, { ...props, ref, className: classes || undefined, ...(as === 'button' && !props.type ? { type: 'button' } : null) }, children);
}
