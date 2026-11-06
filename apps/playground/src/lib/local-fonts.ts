import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/*
 * Personal-use fonts kept out of git in public/local-fonts/ (see its README.txt).
 * The site uses each one only when its file is there, decided at build time, so a
 * deploy without the files serves no @font-face, no request and no 404: the hero
 * keeps its serif title and the footer its DM Sans.
 * Porky's (Fontalicious) and Yellow Banana (MJType) need a commercial licence
 * before they are published on a public site.
 */

const folder = new URL('../../public/local-fonts/', import.meta.url);
const present = (file: string) => existsSync(fileURLToPath(new URL(file, folder)));

export interface LocalFont {
  family: string;
  url: string;
  format: 'truetype' | 'opentype';
}

/** The hero title and the intro's last face. */
export const HERO_FONT: LocalFont | null = present('porkys.ttf') ? { family: "Porky's", url: '/local-fonts/porkys.ttf', format: 'truetype' } : null;

/** The stretch footer's "Motion Kit". */
export const FOOTER_FONT: LocalFont | null = present('yellow-banana.otf') ? { family: 'Yellow Banana', url: '/local-fonts/yellow-banana.otf', format: 'opentype' } : null;

export const fontFace = (font: LocalFont) =>
  `@font-face{font-family:"${font.family}";src:url("${font.url}") format("${font.format}");font-weight:400;font-style:normal;font-display:swap}`;
