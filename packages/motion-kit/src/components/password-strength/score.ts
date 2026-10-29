/*
 * Password strength (pure): length and variety raise the score, common
 * passwords, runs (abc, 123) and repeats (aaa) lower it. 0–4, a label and the
 * checks met. A heuristic for feedback, not a security guarantee: the server
 * decides what it accepts.
 */

export interface PasswordChecks {
  length: boolean;
  lower: boolean;
  upper: boolean;
  number: boolean;
  symbol: boolean;
}

export interface PasswordScore {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  checks: PasswordChecks;
}

export const STRENGTH_LABELS = ['Muy débil', 'Débil', 'Aceptable', 'Fuerte', 'Muy fuerte'] as const;

const COMMON = new Set(
  'password password1 123456 1234567 12345678 123456789 1234567890 qwerty qwerty123 abc123 111111 000000 iloveyou admin welcome letmein monkey dragon contraseña contrasena secreto hola123 football baseball sunshine princess'.split(' '),
);

const runs = (value: string) => {
  const text = value.toLowerCase();
  for (let i = 0; i + 2 < text.length; i++) {
    const [a, b, c] = [text.charCodeAt(i), text.charCodeAt(i + 1), text.charCodeAt(i + 2)];
    if ((b - a === 1 && c - b === 1) || (a - b === 1 && b - c === 1)) return true;
  }
  return false;
};

export function scorePassword(value: string, minLength = 8): PasswordScore {
  const text = String(value ?? '');
  const checks: PasswordChecks = {
    length: text.length >= minLength,
    lower: /[a-zà-ÿ]/.test(text),
    upper: /[A-ZÀ-Þ]/.test(text),
    number: /\d/.test(text),
    symbol: /[^\p{L}\p{N}\s]/u.test(text),
  };
  if (!text) return { score: 0, label: '', checks };
  const variety = [checks.lower, checks.upper, checks.number, checks.symbol].filter(Boolean).length;
  let points = 0;
  if (text.length >= minLength) points += 1;
  if (text.length >= minLength + 4) points += 1;
  if (text.length >= minLength + 8) points += 1;
  if (variety >= 3) points += 1;
  if (variety === 4) points += 1;
  // Penalties count after the cap: a long, varied password with a pattern is not the best.
  points = Math.min(4, points);
  if (/(.)\1\1/.test(text)) points -= 1;
  if (runs(text)) points -= 1;
  if (text.length < minLength) points = Math.min(points, 1);
  if (COMMON.has(text.toLowerCase())) points = 0;
  const score = Math.max(0, Math.min(4, points)) as PasswordScore['score'];
  return { score, label: STRENGTH_LABELS[score], checks };
}
