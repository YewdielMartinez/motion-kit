// Theme preset metadata; keep in sync with the CSS palettes.

/** The 37 Material 3 colour roles every theme defines (`--md-sys-color-<role>`). */
export const ROLES = [
  'background',
  'on-background',
  'surface',
  'surface-dim',
  'surface-bright',
  'surface-container-lowest',
  'surface-container-low',
  'surface-container',
  'surface-container-high',
  'surface-container-highest',
  'on-surface',
  'surface-variant',
  'on-surface-variant',
  'inverse-surface',
  'inverse-on-surface',
  'outline',
  'outline-variant',
  'shadow',
  'scrim',
  'surface-tint',
  'primary',
  'on-primary',
  'primary-container',
  'on-primary-container',
  'inverse-primary',
  'secondary',
  'on-secondary',
  'secondary-container',
  'on-secondary-container',
  'tertiary',
  'on-tertiary',
  'tertiary-container',
  'on-tertiary-container',
  'error',
  'on-error',
  'error-container',
  'on-error-container',
] as const;
export type Role = (typeof ROLES)[number];

export interface ThemePreset {
  readonly id: string;
  readonly name: string;
  /** Hidden from the picker unless showHidden is enabled. */
  readonly hidden: boolean;
  /** Modes with their own palette. OLED is dark-only and uses Black in light mode. */
  readonly modes: readonly ('light' | 'dark')[];
  /** Representative colour (dark surface-tint): swatch and generator seed. */
  readonly seed: string;
}

export const THEMES = [
  { id: 'black', name: 'Black', hidden: true, modes: ['light', 'dark'], seed: '#b4c7ed' },
  { id: 'blue', name: 'Blue', hidden: false, modes: ['light', 'dark'], seed: '#b3c5ff' },
  { id: 'purple', name: 'Purple', hidden: false, modes: ['light', 'dark'], seed: '#d2bcff' },
  { id: 'neogreen', name: 'Neogreen', hidden: false, modes: ['light', 'dark'], seed: '#00e563' },
  { id: 'green', name: 'Green', hidden: true, modes: ['light', 'dark'], seed: '#53e081' },
  { id: 'red', name: 'Red', hidden: false, modes: ['light', 'dark'], seed: '#ffb4ac' },
  { id: 'orange', name: 'Orange', hidden: true, modes: ['light', 'dark'], seed: '#ffc988' },
  { id: 'pink', name: 'Pink', hidden: false, modes: ['light', 'dark'], seed: '#f7acff' },
  { id: 'pastel-pink', name: 'Pastel Pink', hidden: false, modes: ['light', 'dark'], seed: '#ffcee8' },
  { id: 'brown', name: 'Brown', hidden: false, modes: ['light', 'dark'], seed: '#ffb783' },
  { id: 'super-blue', name: 'Super Blue', hidden: false, modes: ['light', 'dark'], seed: '#bcc2ff' },
  { id: 'cold-blue', name: 'Cold Blue', hidden: true, modes: ['light', 'dark'], seed: '#87ceff' },
  { id: 'modern-1', name: 'Modern', hidden: true, modes: ['light', 'dark'], seed: '#b3c5ff' },
  { id: 'gray', name: 'Gray', hidden: false, modes: ['light', 'dark'], seed: '#c6c6c6' },
  { id: 'oled', name: 'Oled', hidden: false, modes: ['dark'], seed: '#9fb8e4' },
  { id: 'funny', name: 'Funny', hidden: true, modes: ['light', 'dark'], seed: '#22d3ee' },
  { id: 'new', name: 'New', hidden: true, modes: ['light', 'dark'], seed: '#c4a68d' },
  { id: 'new2', name: 'New 2', hidden: true, modes: ['light', 'dark'], seed: '#a3ffb7' },
  { id: 'black-green', name: 'Black Green', hidden: true, modes: ['light', 'dark'], seed: '#a0d499' },
] as const satisfies readonly ThemePreset[];

export type ThemeId = (typeof THEMES)[number]['id'];
export const DEFAULT_THEME: ThemeId = 'neogreen';
