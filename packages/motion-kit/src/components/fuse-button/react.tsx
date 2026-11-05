'use client';

import { useRef, type CSSProperties, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createFuseButton, type FuseButtonInstance, type FuseButtonOptions } from './engine';

export interface FuseButtonProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>, FuseButtonOptions {
  /** Leave the kit's styles out (bring your own). */
  unstyled?: boolean;
  instanceRef?: MutableRefObject<FuseButtonInstance | null>;
}

/**
 * <FuseButton onConfirm={() => save()} /> — Cancelar + Confirmar fuse into "Hecho".
 * <FuseButton mode="split" onConfirm={() => remove(id)} /> — Eliminar divides into Cancelar | Sí, eliminar.
 */
export function FuseButton({
  mode,
  labels,
  onConfirm,
  onCancel,
  onStateChange,
  resetAfter,
  gap,
  height,
  tone,
  align,
  surfaceColor,
  primaryColor,
  textColor,
  primaryTextColor,
  successColor,
  gooStrength,
  duration,
  disabled,
  unstyled,
  instanceRef,
  className,
  style,
  ...props
}: FuseButtonProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<FuseButtonInstance | null>(null);
  const confirmed = useLatest(onConfirm);
  const cancelled = useLatest(onCancel);
  const changed = useLatest(onStateChange);
  const labelsKey = JSON.stringify(labels ?? null);
  useIsomorphicLayoutEffect(() => {
    const created = createFuseButton(ref.current, {
      mode,
      labels,
      resetAfter,
      tone,
      align,
      gooStrength,
      duration,
      disabled,
      onConfirm: () => confirmed.current?.(),
      onCancel: () => cancelled.current?.(),
      onStateChange: (state) => changed.current?.(state),
    });
    instance.current = created;
    if (instanceRef) instanceRef.current = created;
    return () => {
      created.destroy();
      instance.current = null;
      if (instanceRef) instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, labelsKey, resetAfter, tone, align, gooStrength, duration]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setDisabled(Boolean(disabled));
  }, [disabled]);

  // Colours and sizes as custom properties, so React owns them (the engine's copies are for HTML).
  const vars: Record<string, string> = {};
  if (surfaceColor) vars['--mk-fuse-surface'] = surfaceColor;
  if (primaryColor) vars['--mk-fuse-primary'] = primaryColor;
  if (textColor) vars['--mk-fuse-text'] = textColor;
  if (primaryTextColor) vars['--mk-fuse-on-primary'] = primaryTextColor;
  if (successColor) vars['--mk-fuse-success'] = successColor;
  if (Number.isFinite(gap)) vars['--mk-fuse-gap'] = `${gap}px`;
  if (Number.isFinite(height)) vars['--mk-fuse-height'] = `${height}px`;
  const classes = [unstyled ? null : 'mk-fuse-button', className].filter(Boolean).join(' ') || undefined;
  return <div {...props} ref={ref} className={classes} style={{ ...vars, ...style } as CSSProperties} />;
}
