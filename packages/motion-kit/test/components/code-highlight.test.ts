import { describe, expect, test } from 'vitest';
import { renderCode, tokenize, tokenLines } from '../../src/components/code-block/highlight';

const samples: Record<string, string> = {
  ts: "import { createChart } from '@yewdiel21/motion-kit';\n// comment\nconst total = items.reduce((a, b) => a + b.value * 2, 0);\nexport type Mode = 'a' | `b${1}`;\n",
  tsx: 'export function Card({ title }: Props) {\n  return <div className="card" data-x={1}>\n    <h2>{title}</h2>\n    {a < b ? <Badge /> : null}\n  </div>;\n}\n',
  json: '{ "name": "motion-kit", "version": 2, "private": true, "list": [1, 2.5e3, null] }',
  css: '.mk-chart { --mk-chart-1: #2a78d6; padding: 0.5rem 1rem !important; color: var(--mk-text); } /* note */',
  html: '<!-- note --><button class="mk-button" data-mk-open="crear">Crear <b>ya</b></button>\n<img src="x" onerror="alert(1)">',
  bash: '# install\nnpm install @yewdiel21/motion-kit gsap && echo "$HOME" --flag=1\n',
};

describe('code highlight', () => {
  test.each(Object.entries(samples))('%s tokens join back to the exact code', (language, code) => {
    expect(tokenize(code, language).map((token) => token.text).join('')).toBe(code);
  });

  test('classifies the main token kinds', () => {
    const kinds = (code: string, language: string) => Object.fromEntries(tokenize(code, language).filter((t) => t.type !== 'plain').map((t) => [t.text, t.type]));
    const ts = kinds(samples.ts!, 'ts');
    expect(ts.import).toBe('keyword');
    expect(ts["'@yewdiel21/motion-kit'"]).toBe('string');
    expect(ts['// comment']).toBe('comment');
    expect(ts.reduce).toBe('function');
    expect(ts['2']).toBe('number');
    const tsx = kinds(samples.tsx!, 'tsx');
    expect(tsx['<div']).toBe('tag');
    expect(tsx.className).toBe('attr');
    expect(tsx['<Badge']).toBe('tag');
    expect(kinds(samples.json!, 'json')['"name"']).toBe('property');
    expect(kinds(samples.css!, 'css')['--mk-chart-1']).toBe('property');
    expect(kinds(samples.css!, 'css')['#2a78d6']).toBe('number');
    expect(kinds(samples.html!, 'html')['onerror']).toBe('attr');
    expect(kinds(samples.bash!, 'bash').npm).toBe('function');
    expect(tokenize('x', 'cobol')).toEqual([{ type: 'plain', text: 'x' }]);
  });

  test('a comparison in TSX is not a tag', () => {
    const tokens = tokenize('const ok = a < b && c > d;', 'tsx');
    expect(tokens.some((token) => token.type === 'tag')).toBe(false);
  });

  test('renders lines as text only; textContent is the code', () => {
    const target = document.createElement('code');
    renderCode(target, samples.html!, 'html', [2]);
    expect(target.querySelector('img, b, button')).toBeNull();
    expect(target.textContent).toBe(samples.html);
    const lines = target.querySelectorAll('[data-mk-code-line]');
    expect(lines.length).toBe(2);
    expect(lines[1]!.hasAttribute('data-mk-highlight')).toBe(true);
    expect(tokenLines(tokenize('a\n\nb', 'ts')).length).toBe(3);
  });
});
