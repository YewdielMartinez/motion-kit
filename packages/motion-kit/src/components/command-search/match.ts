/*
 * Fuzzy matching for the command search: the query's letters must appear in
 * order (case and accents ignored). Word starts and runs of consecutive letters
 * score higher; gaps cost. Returns the matched ranges for highlighting.
 */

export interface Match {
  score: number;
  /** [start, end) ranges in the original text. */
  ranges: Array<[number, number]>;
}

const fold = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function matchScore(query: string, text: string): Match | null {
  const needle = fold(query.trim());
  if (!needle) return { score: 0, ranges: [] };
  // Folding removes combining marks, so map folded positions back to the original text.
  const map: number[] = [];
  let hay = '';
  for (let i = 0; i < text.length; i++) {
    const folded = fold(text[i]!);
    for (const char of folded) {
      hay += char;
      map.push(i);
    }
  }
  // A plain substring wins outright (best at a word start).
  const direct = hay.indexOf(needle);
  if (direct >= 0) {
    const start = direct === 0 || /[\s\-_/.]/.test(hay[direct - 1]!) ? 30 : 15;
    return { score: 100 + start - direct * 0.5, ranges: [[map[direct]!, map[direct + needle.length - 1]! + 1]] };
  }
  let score = 0;
  let at = 0;
  let previous = -2;
  const ranges: Array<[number, number]> = [];
  for (const char of needle) {
    if (char === ' ') continue;
    const found = hay.indexOf(char, at);
    if (found < 0) return null;
    const wordStart = found === 0 || /[\s\-_/.]/.test(hay[found - 1]!);
    score += wordStart ? 8 : found === previous + 1 ? 5 : 1;
    score -= Math.min(4, (found - at) * 0.2);
    const original = map[found]!;
    const last = ranges[ranges.length - 1];
    if (last && last[1] === original) last[1] = original + 1;
    else ranges.push([original, original + 1]);
    previous = found;
    at = found + 1;
  }
  return { score, ranges };
}
