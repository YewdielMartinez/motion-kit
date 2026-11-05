import type { CardBrand } from './card';

/*
 * Simple, original brand marks for identification (inline SVG strings, no artwork files):
 * Mastercard two overlapping circles, Visa bold italic lettering, Amex a blue rounded box,
 * Discover lettering with an orange dot. `card` marks sit on the dark card (white ink);
 * `badge` marks are small light cards for the number field.
 */

export type KnownBrand = Exclude<CardBrand, 'unknown'>;

const svg = (viewBox: string, body: string) => `<svg viewBox="${viewBox}" aria-hidden="true" focusable="false">${body}</svg>`;

const circles = (x: number, y: number, r: number) => {
  const half = r * 0.636;
  const lens = Math.sqrt(r * r - half * half);
  return (
    `<circle cx="${x - half}" cy="${y}" r="${r}" fill="#eb001b"/>` +
    `<circle cx="${x + half}" cy="${y}" r="${r}" fill="#f79e1b"/>` +
    `<path d="M${x} ${y - lens}A${r} ${r} 0 0 1 ${x} ${y + lens}A${r} ${r} 0 0 1 ${x} ${y - lens}Z" fill="#ff5f00"/>`
  );
};

export const CARD_MARKS: Record<KnownBrand, string> = {
  visa: svg('0 0 64 21', '<text x="1" y="19" font-size="22" textLength="61" lengthAdjust="spacingAndGlyphs" fill="currentColor">VISA</text>'),
  mastercard: svg('0 0 40 25', circles(20, 12.5, 11.5)),
  amex: svg('0 0 50 31', '<rect width="50" height="31" rx="6" fill="#1f72cd"/><text x="25" y="20.5" font-size="12.5" text-anchor="middle" textLength="38" lengthAdjust="spacingAndGlyphs" fill="#fff">AMEX</text>'),
  discover: svg(
    '0 0 96 16',
    '<text x="0" y="13.5" font-size="15" textLength="41" lengthAdjust="spacingAndGlyphs" fill="currentColor">DISC</text>' +
      '<circle cx="50.5" cy="8.2" r="6.6" fill="#ff6000"/>' +
      '<text x="59" y="13.5" font-size="15" textLength="37" lengthAdjust="spacingAndGlyphs" fill="currentColor">VER</text>',
  ),
};

const badge = (body: string, fill = '#fff') => svg('0 0 32 21', `<rect x=".5" y=".5" width="31" height="20" rx="4.5" fill="${fill}" stroke="rgb(0 0 0 / .14)"/>${body}`);

export const BADGE_MARKS: Record<KnownBrand, string> = {
  visa: badge('<text x="4.5" y="14.6" font-size="10" textLength="23" lengthAdjust="spacingAndGlyphs" fill="#1a1f71">VISA</text>'),
  mastercard: badge(circles(16, 10.5, 6.2)),
  amex: badge('<text x="16" y="14" font-size="7.6" text-anchor="middle" textLength="22" lengthAdjust="spacingAndGlyphs" fill="#fff">AMEX</text>', '#1f72cd'),
  discover: badge(
    '<text x="3" y="13.4" font-size="6.6" textLength="11" lengthAdjust="spacingAndGlyphs" fill="#231f20">DISC</text>' +
      '<circle cx="16.6" cy="10.9" r="2.5" fill="#ff6000"/>' +
      '<text x="19.6" y="13.4" font-size="6.6" textLength="9.4" lengthAdjust="spacingAndGlyphs" fill="#231f20">VER</text>',
  ),
};
