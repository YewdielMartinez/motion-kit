'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect } from './use-recipe';
import { DEFAULT_THEME } from '../theme/presets';
import { THEME_EVENT, initTheme, setMode, setTheme, type InitThemeOptions, type ThemeMode, type ThemeState } from '../theme/theme';

export interface ThemeContextValue extends ThemeState {
  setTheme: typeof setTheme;
  setMode: typeof setMode;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export interface ThemeProviderProps {
  children?: ReactNode;
  defaultTheme?: InitThemeOptions['default'];
  mode?: ThemeMode;
  storageKey?: string;
}

/**
 * Applies the stored (or default) theme on mount and shares it. Add
 * MK_THEME_HEAD_SCRIPT to <head> as well, so the first paint already has it.
 */
export function ThemeProvider({ children, defaultTheme, mode, storageKey }: ThemeProviderProps) {
  const [state, setState] = useState<ThemeState>(() => ({ id: defaultTheme ?? DEFAULT_THEME, mode: mode ?? 'system', resolved: 'light' }));
  useIsomorphicLayoutEffect(() => {
    const onChange = (event: Event) => setState((event as CustomEvent<ThemeState>).detail);
    document.addEventListener(THEME_EVENT, onChange);
    setState(initTheme({ default: defaultTheme, mode, storageKey }));
    return () => document.removeEventListener(THEME_EVENT, onChange);
  }, [defaultTheme, mode, storageKey]);
  const value = useMemo(() => ({ ...state, setTheme, setMode }), [state]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme() needs a <ThemeProvider> above it');
  return value;
}
