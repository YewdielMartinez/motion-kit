'use client';

import { useRef, type CSSProperties } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createThemePicker, type ThemePickerOptions } from './engine';

export interface ThemePickerProps extends ThemePickerOptions {
  className?: string;
  style?: CSSProperties;
  /** Skip the base class (style it yourself). */
  unstyled?: boolean;
}

/** Stepbro's theme picker. Wrap the app in <ThemeProvider> to read the choice. */
export function ThemePicker({ className, style, unstyled, themes, showHidden, labels, onChange }: ThemePickerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const change = useLatest(onChange);
  const themeKey = themes?.join(',');
  useIsomorphicLayoutEffect(() => {
    const picker = createThemePicker(ref.current, {
      themes: themeKey ? themeKey.split(',') : undefined,
      showHidden,
      labels,
      onChange: (id) => change.current?.(id),
    });
    return () => picker.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themeKey, showHidden, labels?.group]);
  const classes = [unstyled ? null : 'mk-theme-picker', className].filter(Boolean).join(' ');
  return <div ref={ref} className={classes || undefined} style={style} />;
}
