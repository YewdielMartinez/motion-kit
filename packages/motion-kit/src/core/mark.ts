/*
 * Marking matches (tree-view, json-viewer, data-table): text folded for
 * comparing (accents and case ignored), and text with the matches of a query
 * wrapped in <mark>.
 */

/** Lower case without accents ("Canción" → "cancion"); lengths stay the same for precomposed text. */
export const foldText = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** `text` with the folded matches of `query` in <mark> (accents and case ignored). */
export function markText(text: string, query: string): DocumentFragment {
  const fragment = document.createDocumentFragment();
  const needle = foldText(query.trim());
  if (!needle) {
    fragment.append(text);
    return fragment;
  }
  const hay = foldText(text);
  let at = 0;
  for (let found = hay.indexOf(needle); found >= 0; found = hay.indexOf(needle, found + needle.length)) {
    if (found > at) fragment.append(text.slice(at, found));
    const mark = document.createElement('mark');
    mark.textContent = text.slice(found, found + needle.length);
    fragment.append(mark);
    at = found + needle.length;
  }
  if (at < text.length) fragment.append(text.slice(at));
  return fragment;
}
