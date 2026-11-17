/**
 * The Google Fonts stylesheet `css/fonts` imports (DM Sans, Geist Mono and Material Symbols Rounded).
 * Prefer two tags in the document head over the CSS `@import` (which is found late, after the sheet that
 * holds it): `<link rel="preconnect" href="https://fonts.googleapis.com">`,
 * `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>` and `<link rel="stylesheet" href={FONTS_URL}>`.
 * A test keeps this equal to src/css/fonts.css.
 */
export const FONTS_URL =
  'https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&family=Geist+Mono:wght@100..900&family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,100..700,0..1,0&display=swap';
