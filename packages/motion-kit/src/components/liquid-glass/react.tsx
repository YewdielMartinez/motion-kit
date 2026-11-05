'use client';

import { createElement, forwardRef, useCallback, useRef, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createLiquidGlass, type LiquidGlassInstance, type LiquidGlassOptions } from './engine';

export interface LiquidGlassProps extends HTMLAttributes<HTMLElement>, LiquidGlassOptions {
  /** Element to render (default 'div'; 'button' and 'a' press). */
  as?: 'div' | 'span' | 'p' | 'section' | 'article' | 'aside' | 'nav' | 'header' | 'footer' | 'label' | 'button' | 'a' | 'form';
  /** Shape preset: adds .mk-liquid-glass--<variant>. */
  variant?: 'pill' | 'button' | 'circle' | 'card';
  /** Drop the .mk-liquid-glass classes (bring your own styles). */
  unstyled?: boolean;
  /** The live engine (moveTo, refresh, mode). */
  instanceRef?: Ref<LiquidGlassInstance>;
  /** For as="a". */
  href?: string;
  /** For as="button". */
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  children?: ReactNode;
}

const assign = <T,>(target: Ref<T> | undefined, value: T | null) => {
  if (typeof target === 'function') target(value);
  else if (target) (target as { current: T | null }).current = value;
};

/**
 * <LiquidGlass variant="pill">…</LiquidGlass>, <LiquidGlass as="button" variant="button">Guardar</LiquidGlass>
 * or a lens: <LiquidGlass variant="circle" movable />. Options change in place, without a new engine.
 */
export const LiquidGlass = forwardRef<HTMLElement, LiquidGlassProps>(function LiquidGlass(
  {
    as = 'div',
    variant,
    unstyled,
    className,
    children,
    instanceRef,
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
    movable,
    label,
    onMove,
    ...props
  },
  forwarded,
) {
  const ref = useRef<HTMLElement | null>(null);
  const instance = useRef<LiquidGlassInstance | null>(null);
  const move = useLatest(onMove);
  const look = { thickness, bezel, ior, blur, specularOpacity, specularSaturation, tint, tintOpacity, surface, scale, radius, lightAngle, fallback };
  const latest = useLatest(look);
  const key = JSON.stringify(look);
  useIsomorphicLayoutEffect(() => {
    const created = createLiquidGlass(ref.current, { ...latest.current, movable, label, onMove: (position) => move.current?.(position) });
    instance.current = created;
    assign(instanceRef, created);
    return () => {
      assign(instanceRef, null);
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movable, label]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setOptions(latest.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const classes = [unstyled ? null : 'mk-liquid-glass', variant && !unstyled ? `mk-liquid-glass--${variant}` : null, className].filter(Boolean).join(' ');
  const setRef = useCallback(
    (node: HTMLElement | null) => {
      ref.current = node;
      assign(forwarded, node);
    },
    [forwarded],
  );
  return createElement(as, { ...props, ref: setRef, className: classes || undefined, ...(as === 'button' && !props.type ? { type: 'button' } : null) }, children);
});
