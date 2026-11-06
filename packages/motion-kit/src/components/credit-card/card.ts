/*
 * Card number helpers (pure): brand by prefix, grouping, Luhn, expiry and CVC
 * length. They validate format only; payment checks belong to the app's processor.
 */

export type CardBrand = 'visa' | 'mastercard' | 'amex' | 'discover' | 'unknown';

/** Name of each brand (the marks that show on the card are in brand-marks.ts). */
export const BRAND_LABELS: Record<CardBrand, string> = { visa: 'VISA', mastercard: 'Mastercard', amex: 'AMEX', discover: 'Discover', unknown: '' };

const only = (text: string) => String(text ?? '').replace(/\D/g, '');

export function detectBrand(number: string): CardBrand {
  const digits = only(number);
  if (/^4/.test(digits)) return 'visa';
  if (/^3[47]/.test(digits)) return 'amex';
  if (/^(6011|65|64[4-9])/.test(digits)) return 'discover';
  const two = Number(digits.slice(0, 2));
  const four = Number(digits.slice(0, 4));
  if ((two >= 51 && two <= 55) || (digits.length >= 4 && four >= 2221 && four <= 2720)) return 'mastercard';
  return 'unknown';
}

/** Digit groups of a brand: Amex 4-6-5, the rest 4-4-4-4. */
export const cardGroups = (brand: CardBrand) => (brand === 'amex' ? [4, 6, 5] : [4, 4, 4, 4]);
export const cardLength = (brand: CardBrand) => cardGroups(brand).reduce((sum, n) => sum + n, 0);
export const cvcLength = (brand: CardBrand) => (brand === 'amex' ? 4 : 3);

/** Digits with a space between groups. */
export function formatNumber(number: string, brand = detectBrand(number)) {
  const digits = only(number).slice(0, cardLength(brand));
  const parts: string[] = [];
  let at = 0;
  for (const size of cardGroups(brand)) {
    if (at >= digits.length) break;
    parts.push(digits.slice(at, at + size));
    at += size;
  }
  return parts.join(' ');
}

export function luhn(number: string) {
  const digits = only(number);
  if (digits.length < 12) return false;
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let n = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  return sum % 10 === 0;
}

export interface Expiry {
  month: number;
  year: number;
  /** MM/YY as typed so far. */
  text: string;
  valid: boolean;
}

/** MM/YY from what was typed; valid when complete and not before the current month. */
export function parseExpiry(text: string, now = new Date()): Expiry {
  const digits = only(text).slice(0, 4);
  let formatted = digits;
  // A first digit above 1 is a month on its own: 4 → 04.
  if (/^[2-9]$/.test(digits)) formatted = `0${digits}`;
  if (formatted.length >= 2) formatted = `${formatted.slice(0, 2)}/${formatted.slice(2)}`;
  const month = Number(formatted.slice(0, 2));
  const year = formatted.length === 5 ? 2000 + Number(formatted.slice(3, 5)) : NaN;
  const end = new Date(year, month, 1);
  const valid = formatted.length === 5 && month >= 1 && month <= 12 && end > new Date(now.getFullYear(), now.getMonth(), 1);
  return { month, year, text: formatted, valid };
}
