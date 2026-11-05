/*
 * A small Markdown reader for the component READMEs (build time only). It covers what the READMEs use:
 * headings, paragraphs, lists (one nested level), tables, block quotes, fenced code, inline code, bold,
 * italics and links. Code blocks stay separate blocks so the page renders them with the kit's CodeBlock.
 */

export type Block =
  | { type: 'heading'; depth: number; text: string; html: string; id: string }
  | { type: 'code'; lang: string; code: string }
  | { type: 'html'; html: string };

export interface InlineOptions {
  /** Rewrite a link target (README links become documentation routes). */
  link?: (href: string) => string;
}

const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const slugify = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/`/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'seccion';

/** Plain text of an inline Markdown string (for ids and the table of contents). */
export const plain = (value: string) => value.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[`*_]/g, '').trim();

function emphasis(text: string) {
  return escape(text)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>');
}

export function inline(source: string, options: InlineOptions = {}): string {
  const pattern = /`([^`]+)`|\[((?:[^\]`]|`[^`]*`)+)\]\(([^)\s]+)\)/g;
  let out = '';
  let last = 0;
  for (const match of source.matchAll(pattern)) {
    out += emphasis(source.slice(last, match.index));
    if (match[1] !== undefined) out += `<code>${escape(match[1])}</code>`;
    else {
      const href = options.link ? options.link(match[3]!) : match[3]!;
      const external = /^https?:/.test(href);
      out += `<a href="${escape(href)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${inline(match[2]!, options)}</a>`;
    }
    last = match.index! + match[0].length;
  }
  return out + emphasis(source.slice(last));
}

const cells = (row: string) => row.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map(cell => cell.trim().replace(/\\\|/g, '|'));
const isTableRule = (line: string | undefined) => !!line && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line);
const listItem = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;

export function parse(source: string, options: InlineOptions = {}): Block[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks: Block[] = [];
  const ids = new Map<string, number>();
  let paragraph: string[] = [];
  const flush = () => {
    if (!paragraph.length) return;
    blocks.push({ type: 'html', html: `<p>${inline(paragraph.join(' '), options)}</p>` });
    paragraph = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const fence = line.match(/^\s*(```+|~~~+)\s*([\w+-]*)/);
    if (fence) {
      flush();
      const code: string[] = [];
      const close = fence[1]!;
      while (++i < lines.length && !lines[i]!.trim().startsWith(close)) code.push(lines[i]!);
      blocks.push({ type: 'code', lang: fence[2] || 'text', code: code.join('\n') });
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (heading) {
      flush();
      const text = plain(heading[2]!);
      let id = slugify(text);
      const seen = ids.get(id) ?? 0;
      ids.set(id, seen + 1);
      if (seen) id = `${id}-${seen + 1}`;
      blocks.push({ type: 'heading', depth: heading[1]!.length, text, html: inline(heading[2]!, options), id });
      continue;
    }
    if (line.trim().startsWith('|') && isTableRule(lines[i + 1])) {
      flush();
      const head = cells(line);
      i++;
      const rows: string[][] = [];
      while (i + 1 < lines.length && lines[i + 1]!.trim().startsWith('|')) rows.push(cells(lines[++i]!));
      blocks.push({
        type: 'html',
        html: `<div class="docs-table"><table><thead><tr>${head.map(cell => `<th>${inline(cell, options)}</th>`).join('')}</tr></thead><tbody>${rows
          .map(row => `<tr>${head.map((_, index) => `<td>${inline(row[index] ?? '', options)}</td>`).join('')}</tr>`)
          .join('')}</tbody></table></div>`,
      });
      continue;
    }
    if (listItem.test(line)) {
      flush();
      const ordered = /\d/.test(line.match(listItem)![2]!);
      const items: { text: string; children: string[] }[] = [];
      const base = line.match(listItem)![1]!.length;
      for (; i < lines.length; i++) {
        const current = lines[i]!;
        const item = current.match(listItem);
        if (item && item[1]!.length <= base + 1) items.push({ text: item[3]!, children: [] });
        else if (item && items.length) items[items.length - 1]!.children.push(item[3]!);
        else if (current.trim() && /^\s+/.test(current) && items.length) items[items.length - 1]!.text += ` ${current.trim()}`;
        else { i--; break; }
      }
      const tag = ordered ? 'ol' : 'ul';
      blocks.push({
        type: 'html',
        html: `<${tag}>${items
          .map(item => `<li>${inline(item.text, options)}${item.children.length ? `<ul>${item.children.map(child => `<li>${inline(child, options)}</li>`).join('')}</ul>` : ''}</li>`)
          .join('')}</${tag}>`,
      });
      continue;
    }
    if (/^\s*>/.test(line)) {
      flush();
      const quote: string[] = [];
      for (; i < lines.length && /^\s*>/.test(lines[i]!); i++) quote.push(lines[i]!.replace(/^\s*>\s?/, ''));
      i--;
      blocks.push({ type: 'html', html: `<blockquote>${inline(quote.join(' '), options)}</blockquote>` });
      continue;
    }
    if (!line.trim()) { flush(); continue; }
    paragraph.push(line.trim());
  }
  flush();
  return blocks;
}

