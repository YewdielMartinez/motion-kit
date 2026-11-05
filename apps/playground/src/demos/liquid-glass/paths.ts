/** Lens surfaces for the demo toolbar: each icon is the profile of the rim. */
export const SURFACE_TOOLS = [
  { value: 'squircle', label: 'Squircle', path: 'M3 18.5C3 9 5.5 7.5 12 7.5s9 1.5 9 11' },
  { value: 'circle', label: 'Círculo', path: 'M3 18.5a9 9 0 0118 0' },
  { value: 'concave', label: 'Cóncava', path: 'M3 6.5c.6 8.4 4 11 9 11s8.4-2.6 9-11' },
  { value: 'lip', label: 'Labio', path: 'M3 18.5C3 10 5 8 7.5 8S10.5 13 12 13s2-5 4.5-5S21 10 21 18.5' },
] as const;

export type SurfaceValue = (typeof SURFACE_TOOLS)[number]['value'];

export const SEARCH_PATH = 'M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM15.5 15.5L20 20';
export const MINUS_PATH = 'M6 12h12';
export const PLUS_PATH = 'M12 6v12M6 12h12';
export const CENTER_PATH = 'M12 3v4M12 17v4M3 12h4M17 12h4M12 15a3 3 0 100-6 3 3 0 000 6z';

/** Lens diameters the − / + buttons step through (px). */
export const LENS_SIZES = [112, 136, 160, 188] as const;
