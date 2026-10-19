/** Mount markup in a fresh host element attached to the document. */
export function mount(html: string) {
  const host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  return host;
}

/** Inline style attributes emptied by a revert are equivalent to no attribute. */
export const clean = (html: string) => html.replace(/ style=""/g, '');

/**
 * `clean` plus whitespace between tags. jsdom lays nothing out, so GSAP thinks
 * every element is hidden and, to measure a transform, moves it to the end of
 * the document and back before its next element sibling — which shifts the
 * whitespace text around it (elements keep their order). Browsers only do this
 * for zero-width elements, which the engines avoid with clearStyles.
 */
export const cleanLoose = (html: string) => clean(html).replace(/>\s+</g, '><').replace(/\s+</g, '<').trim();
