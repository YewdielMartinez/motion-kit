/** Palettes the demo offers; `tema` leaves the colours to the theme (or the preset). */
export const PALETTES: Record<string, string[] | undefined> = {
  tema: undefined,
  atardecer: ['#ff9a62', '#e5527a', '#7b4fd1'],
  oceano: ['#2f7de1', '#27c1c9', '#4b4fd6'],
  bosque: ['#3fa56b', '#b7d45a', '#1f7a6e'],
  grafito: ['#9aa0aa', '#4b505a', '#c9ccd2'],
};

export const PALETTE_OPTIONS = [
  { value: 'tema', label: 'Del tema' },
  { value: 'atardecer', label: 'Atardecer' },
  { value: 'oceano', label: 'Océano' },
  { value: 'bosque', label: 'Bosque' },
  { value: 'grafito', label: 'Grafito' },
];

export const VARIANT_OPTIONS = [
  { value: 'blobs', label: 'Manchas' },
  { value: 'aurora', label: 'Aurora' },
  { value: 'mesh', label: 'Malla' },
  { value: 'dots', label: 'Puntos' },
  { value: 'grid', label: 'Cuadrícula' },
  { value: 'plain', label: 'Superficie' },
];

export const PRESET_OPTIONS = [
  { value: 'none', label: 'Ninguno' },
  { value: 'calm', label: 'Calma' },
  { value: 'vivid', label: 'Vivo' },
  { value: 'night', label: 'Noche' },
  { value: 'paper', label: 'Papel' },
  { value: 'studio', label: 'Estudio' },
];

/** What each preset sets (variant, layers, speed), only so the demo's controls can show it; the engine owns the real values. */
export const PRESET_LOOK: Record<string, { variant: string; blobs: number; speed: number }> = {
  none: { variant: 'blobs', blobs: 2, speed: 1 },
  calm: { variant: 'blobs', blobs: 3, speed: 0.55 },
  vivid: { variant: 'blobs', blobs: 4, speed: 1.6 },
  night: { variant: 'aurora', blobs: 3, speed: 0.7 },
  paper: { variant: 'dots', blobs: 2, speed: 0.6 },
  studio: { variant: 'grid', blobs: 2, speed: 0.5 },
};

/** Layers each variant starts with when nothing says otherwise. */
export const VARIANT_COUNT: Record<string, number> = { blobs: 2, aurora: 3, mesh: 4, dots: 2, grid: 2, plain: 1 };
