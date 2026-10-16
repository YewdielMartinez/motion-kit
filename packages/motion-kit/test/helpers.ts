/** Mount markup in a fresh host element attached to the document. */
export function mount(html: string) {
  const host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  return host;
}

/** Inline style attributes emptied by a revert are equivalent to no attribute. */
export const clean = (html: string) => html.replace(/ style=""/g, '');
