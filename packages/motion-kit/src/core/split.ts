/**
 * Split text for animation and put it back afterwards. Words become inline-block
 * spans (so they can move); spaces stay plain text so lines still wrap. Elements
 * matched by `exclude` (tables, code) are left whole.
 */
export interface Split {
  parts: HTMLElement[];
  revert(): void;
}

export interface SplitWordsOptions {
  exclude?: string[];
  className?: string;
}

export function splitWords(el: HTMLElement, { exclude = ['table', 'pre'], className = 'mk-split-word' }: SplitWordsOptions = {}): Split {
  const parts: HTMLElement[] = [];
  const replaced: Array<[Text, Node[]]> = [];
  const skip = exclude.join(',');
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = (node as Text).parentElement;
    if (skip && parent?.closest(skip) && el.contains(parent.closest(skip))) continue;
    if ((node as Text).data.trim()) texts.push(node as Text);
  }
  for (const text of texts) {
    const pieces = text.data.split(/(\s+)/);
    const nodes: Node[] = [];
    for (const piece of pieces) {
      if (!piece) continue;
      if (/^\s+$/.test(piece)) {
        nodes.push(document.createTextNode(piece));
        continue;
      }
      const span = document.createElement('span');
      span.className = className;
      span.style.display = 'inline-block';
      span.textContent = piece;
      parts.push(span);
      nodes.push(span);
    }
    text.replaceWith(...nodes);
    replaced.push([text, nodes]);
  }
  let reverted = false;
  return {
    parts,
    revert() {
      if (reverted) return;
      reverted = true;
      for (const [text, nodes] of replaced.reverse()) {
        nodes[0]?.parentNode?.insertBefore(text, nodes[0]);
        for (const node of nodes) node.parentNode?.removeChild(node);
      }
      el.normalize();
    },
  };
}

type Segmenter = { segment(text: string): Iterable<{ segment: string }> };

/** User-perceived characters (emoji with modifiers stay whole), at most `limit`. */
export function splitGraphemes(text: string, limit = 64): string[] {
  const Ctor = (Intl as unknown as { Segmenter?: new (locale?: string, options?: { granularity: string }) => Segmenter }).Segmenter;
  const all = Ctor ? Array.from(new Ctor(undefined, { granularity: 'grapheme' }).segment(text), (part) => part.segment) : Array.from(text);
  return all.slice(0, limit);
}
