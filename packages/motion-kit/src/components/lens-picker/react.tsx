'use client';

import { useReducer, useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createLensPicker, type LensPickerInstance, type LensPickerOptions } from './engine';

export interface LensPickerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onInput' | 'defaultValue' | 'color' | 'dangerouslySetInnerHTML'>, LensPickerOptions {
  /** Leaves out the class that brings the kit's styles. */
  unstyled?: boolean;
  instanceRef?: { current: LensPickerInstance | null };
}

/**
 * <LensPicker options={projects} value={project} onChange={setProject} />.
 * Children may hold a [data-mk-lens-preview] slot for the preview.
 */
export function LensPicker({ options, value, defaultValue, name, label, side, radius, spread, visible, blur, fade, ticks, loop, disabled, color, metaColor, tickColor, markColor, lineColor, onInput, onChange, instanceRef, unstyled, className, children, ...props }: LensPickerProps) {
  const ref = useRef<HTMLDivElement>(null), instance = useRef<LensPickerInstance | null>(null);
  const changed = useLatest(onChange), input = useLatest(onInput), latest = useLatest(options), controlled = useLatest(value);
  const [, refresh] = useReducer((revision: number) => revision + 1, 0);
  const last = useRef(value ?? defaultValue);
  const look = { name, label, side, radius, spread, visible, blur, fade, ticks, loop, disabled, color, metaColor, tickColor, markColor, lineColor };
  const lookKey = JSON.stringify(look);
  const created = useRef(false);
  useIsomorphicLayoutEffect(() => {
    const picker = createLensPicker(ref.current, {
      ...look,
      options: latest.current,
      value: value ?? last.current,
      onInput: (next) => { last.current = next; input.current?.(next); },
      onChange: (next) => {
        last.current = next;
        changed.current?.(next);
        if (controlled.current !== undefined) refresh();
      },
    });
    instance.current = picker;
    if (instanceRef) instanceRef.current = picker;
    return () => {
      last.current = picker.value;
      picker.destroy();
      instance.current = null;
      created.current = false;
      if (instanceRef) instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const key = JSON.stringify(options ?? []);
  useIsomorphicLayoutEffect(() => {
    if (created.current) instance.current?.setOptions(options ?? []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useIsomorphicLayoutEffect(() => {
    if (created.current) instance.current?.update(look);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookKey]);
  useIsomorphicLayoutEffect(() => {
    created.current = true;
    if (value !== undefined) instance.current?.setValue(value);
  });
  const classes = [unstyled ? null : 'mk-lens-picker', className].filter(Boolean).join(' ');
  return (
    <div {...props} ref={ref} className={classes || undefined}>
      {children}
    </div>
  );
}
