import registry from '../../../../packages/motion-kit/registry.json' with { type: 'json' };
import { parse, slugify, type Block } from './markdown';

/*
 * Component documentation from each entry's README (packages/motion-kit/src/<path>/README.md), split into sections.
 * Sections about one framework ("React", "HTML / Astro", "Vanilla") are tagged so the page shows the one the reader
 * chose; the rest are shared. Links between READMEs become documentation routes.
 */

export type Framework = 'vanilla' | 'react';
export interface DocSection {
  id: string;
  title: string;
  /** null: shown for both frameworks. */
  framework: Framework | null;
  blocks: Array<Block & { framework?: Framework }>;
}
export interface EntryDocs {
  /** Text before the first section (what it does and how it moves). */
  intro: Array<Block & { framework?: Framework }>;
  sections: DocSection[];
  /** The README path inside the package, for the source link. */
  path: string | null;
}

const raw = import.meta.glob<string>('../../../../packages/motion-kit/src/**/README.md', { query: '?raw', import: 'default', eager: true });
const byPath = new Map(Object.entries(raw).map(([key, value]) => [key.replace(/^.*packages\/motion-kit\/src\//, ''), value]));
const entries = registry.entries as Record<string, { files: string[] }>;
export const REPO = 'https://github.com/YewdielMartinez/motion-kit';
export const SOURCE = `${REPO}/tree/main/packages/motion-kit/src`;

const normal = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
function frameworkOf(title: string): Framework | 'both' | null {
  const name = normal(title);
  if (name === 'react' || name === 'react / next.js') return 'react';
  if (['html / astro', 'vanilla / astro', 'vanilla', 'html', 'astro', 'vanilla / typescript'].includes(name)) return 'vanilla';
  if (name === 'react y html' || name === 'react y vanilla') return 'both';
  return null;
}
const VANILLA_CODE = new Set(['html', 'astro', 'xml']);
const REACT_CODE = new Set(['tsx', 'jsx']);

/** Inside a shared section, an HTML example and a TSX example are the two frameworks' versions of the same thing. */
function tagCode(blocks: Block[]): DocSection['blocks'] {
  const codes = blocks.filter(block => block.type === 'code') as Array<Extract<Block, { type: 'code' }>>;
  const both = codes.some(block => VANILLA_CODE.has(block.lang)) && codes.some(block => REACT_CODE.has(block.lang));
  if (!both) return blocks;
  return blocks.map(block => {
    if (block.type !== 'code') return block;
    if (VANILLA_CODE.has(block.lang)) return { ...block, framework: 'vanilla' as const };
    if (REACT_CODE.has(block.lang)) return { ...block, framework: 'react' as const };
    return block;
  });
}

function linkFrom(dir: string) {
  return (href: string) => {
    if (/^(https?:|mailto:|#|\/)/.test(href)) return href;
    const readme = href.match(/(?:^|\/)([\w-]+)\/README\.md(#.*)?$/);
    if (readme && readme[1]! in entries) return `/${readme[1]}/${readme[2] ?? ''}`;
    // Anything else in the package: its source on GitHub.
    const parts = `${dir}/${href}`.split('/');
    const resolved: string[] = [];
    for (const part of parts) {
      if (part === '..') resolved.pop();
      else if (part && part !== '.') resolved.push(part);
    }
    return `${SOURCE}/${resolved.join('/')}`;
  };
}

const cache = new Map<string, EntryDocs>();
export function docsFor(name: string): EntryDocs {
  const cached = cache.get(name);
  if (cached) return cached;
  const path = entries[name]?.files.find(file => file.endsWith('README.md')) ?? null;
  const source = path ? byPath.get(path) : undefined;
  const result: EntryDocs = { intro: [], sections: [], path };
  if (!path || !source) { cache.set(name, result); return result; }
  const blocks = parse(source, { link: linkFrom(path.replace(/\/README\.md$/, '')) });
  let current: { title: string; id: string; blocks: Block[] } | null = null;
  const intro: Block[] = [];
  const raw: Array<{ title: string; id: string; blocks: Block[] }> = [];
  for (const block of blocks) {
    if (block.type === 'heading' && block.depth === 1) continue;
    if (block.type === 'heading' && block.depth === 2) {
      current = { title: block.text, id: block.id, blocks: [] };
      raw.push(current);
      continue;
    }
    // Deeper headings become h3/h4 of their section.
    (current ? current.blocks : intro).push(block.type === 'heading' ? { ...block, depth: Math.min(4, Math.max(3, block.depth)) } : block);
  }
  result.intro = tagCode(intro);
  for (const section of raw) {
    const framework = frameworkOf(section.title);
    if (framework === 'both') {
      result.sections.push({ id: section.id, title: section.title, framework: null, blocks: tagCode(section.blocks) });
    } else {
      result.sections.push({ id: section.id, title: section.title, framework, blocks: framework ? section.blocks : tagCode(section.blocks) });
    }
  }
  cache.set(name, result);
  return result;
}

export const sectionId = (title: string) => slugify(title);

