/*
 * A small syntax highlighter for code blocks: no dependency, no HTML parsing.
 * It splits code into typed tokens whose texts concatenate back to the exact
 * input, then builds one [data-mk-code-line] per line with spans created
 * through textContent, so markup in the code is always shown, never run.
 * Languages: ts, js, tsx, jsx, json, css, html (also xml, svg, astro, vue), bash (sh, shell, zsh).
 */

export type TokenType = 'plain' | 'keyword' | 'string' | 'comment' | 'number' | 'tag' | 'attr' | 'property' | 'function' | 'punctuation' | 'operator';

export interface Token {
  type: TokenType;
  text: string;
}

type Family = 'script' | 'markup' | 'css' | 'shell' | 'json' | 'plain';

const ALIASES: Record<string, Family> = {
  ts: 'script',
  typescript: 'script',
  js: 'script',
  javascript: 'script',
  mjs: 'script',
  cjs: 'script',
  tsx: 'script',
  jsx: 'script',
  json: 'json',
  css: 'css',
  scss: 'css',
  html: 'markup',
  xml: 'markup',
  svg: 'markup',
  astro: 'markup',
  vue: 'markup',
  bash: 'shell',
  sh: 'shell',
  shell: 'shell',
  zsh: 'shell',
  console: 'shell',
};

const JSX = new Set(['tsx', 'jsx', 'astro', 'vue']);

const SCRIPT_KEYWORDS = new Set(
  'import export from as default const let var function return if else for while do switch case break continue new class extends super this typeof instanceof in of await async yield try catch finally throw delete void interface type enum implements public private protected readonly static declare namespace keyof satisfies true false null undefined'.split(
    ' ',
  ),
);
const SHELL_KEYWORDS = new Set('if then else elif fi for in do done while until case esac function return export local set unset echo cd source'.split(' '));

/** The language a code block uses, or 'plain'. */
export function languageFamily(language: string | undefined): Family {
  return ALIASES[(language ?? '').trim().toLowerCase()] ?? 'plain';
}

interface Rule {
  type: TokenType;
  re: RegExp;
}

const sticky = (source: string) => new RegExp(source, 'y');

const RULES: Record<Exclude<Family, 'plain'>, Rule[]> = {
  script: [
    { type: 'comment', re: sticky(String.raw`\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)`) },
    { type: 'string', re: sticky(String.raw`"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|\`(?:\\[\s\S]|[^\`\\])*\`?`) },
    { type: 'number', re: sticky(String.raw`\b(?:0[xX][\da-fA-F_]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?n?)\b`) },
    { type: 'punctuation', re: sticky(String.raw`[{}()[\];,.]`) },
    { type: 'operator', re: sticky(String.raw`=>|[=!<>]=?=?|&&|\|\||\?\??|[+\-*/%&|^~:]`) },
  ],
  json: [
    { type: 'property', re: sticky(String.raw`"(?:\\.|[^"\\\n])*"(?=\s*:)`) },
    { type: 'string', re: sticky(String.raw`"(?:\\.|[^"\\\n])*"?`) },
    { type: 'number', re: sticky(String.raw`-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b`) },
    { type: 'keyword', re: sticky(String.raw`\b(?:true|false|null)\b`) },
    { type: 'punctuation', re: sticky(String.raw`[{}[\],:]`) },
  ],
  css: [
    { type: 'comment', re: sticky(String.raw`\/\*[\s\S]*?(?:\*\/|$)`) },
    { type: 'string', re: sticky(String.raw`"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?`) },
    { type: 'keyword', re: sticky(String.raw`@[\w-]+|!important`) },
    { type: 'property', re: sticky(String.raw`--[\w-]+|[a-zA-Z-]+(?=\s*:(?!:))`) },
    { type: 'number', re: sticky(String.raw`#[\da-fA-F]{3,8}\b|-?\d*\.?\d+(?:%|[a-zA-Z]+)?`) },
    { type: 'function', re: sticky(String.raw`[\w-]+(?=\()`) },
    { type: 'punctuation', re: sticky(String.raw`[{}()[\];,:]`) },
  ],
  markup: [
    { type: 'comment', re: sticky(String.raw`<!--[\s\S]*?(?:-->|$)`) },
    { type: 'tag', re: sticky(String.raw`<\/?[A-Za-z][\w.:-]*|\/?>`) },
    { type: 'string', re: sticky(String.raw`"[^"\n]*"?|'[^'\n]*'?`) },
    { type: 'attr', re: sticky(String.raw`[\w:@.-]+(?==)`) },
    { type: 'punctuation', re: sticky(String.raw`[{}=]`) },
  ],
  shell: [
    { type: 'comment', re: sticky(String.raw`(?:^|(?<=\s))#[^\n]*`) },
    { type: 'string', re: sticky(String.raw`"(?:\\.|[^"\\])*"?|'[^']*'?`) },
    { type: 'property', re: sticky(String.raw`\$\{?[\w@#?*]+\}?`) },
    { type: 'attr', re: sticky(String.raw`(?<=\s)--?[\w-]+(?:=[^\s]*)?`) },
    { type: 'number', re: sticky(String.raw`\b\d+\b`) },
    { type: 'operator', re: sticky(String.raw`&&|\|\||[|>&;]`) },
  ],
};

const IDENT = /[A-Za-z_$][\w$-]*/y;
const JSX_OPEN = /<\/?(?:[A-Za-z][\w.:-]*(?=[\s/>])|(?=>))/y;
const JSX_CLOSE = /\/?>/y;
const JSX_ATTR = /[A-Za-z_:][\w:-]*(?==)/y;

const lastMeaningful = (tokens: Token[]) => {
  for (let i = tokens.length - 1; i >= 0; i--) if (tokens[i]!.text.trim()) return tokens[i]!;
  return null;
};

/** Typed tokens whose texts join back to `code` exactly. */
export function tokenize(code: string, language?: string): Token[] {
  const text = String(code ?? '');
  const family = languageFamily(language);
  if (family === 'plain') return text ? [{ type: 'plain', text }] : [];
  const rules = RULES[family];
  const jsx = family === 'script' && JSX.has((language ?? '').trim().toLowerCase());
  const tokens: Token[] = [];
  const push = (type: TokenType, value: string) => {
    const last = tokens[tokens.length - 1];
    if (last && last.type === 'plain' && type === 'plain') last.text += value;
    else tokens.push({ type, text: value });
  };
  const take = (re: RegExp, at: number) => {
    re.lastIndex = at;
    const match = re.exec(text);
    return match && match[0] ? match[0] : null;
  };
  let i = 0;
  // Inside `<…>` (markup and JSX), and how deep in JSX children we are.
  let inTag = false;
  let closing = false;
  let depth = 0;
  scan: while (i < text.length) {
    if (jsx) {
      if (!inTag) {
        const open = take(JSX_OPEN, i);
        const before = lastMeaningful(tokens);
        // `a < b` is a comparison; a tag follows `(`, `{`, `=`, `return`, another tag or JSX children.
        if (open && (depth > 0 || !before || /[({>=,?:;[]$/.test(before.text) || before.text === 'return')) {
          push('tag', open);
          inTag = true;
          closing = open.startsWith('</');
          i += open.length;
          continue;
        }
      } else {
        const close = take(JSX_CLOSE, i);
        if (close) {
          push('tag', close);
          inTag = false;
          if (closing) depth = Math.max(0, depth - 1);
          else if (close === '>') depth += 1;
          i += close.length;
          continue;
        }
        const attr = take(JSX_ATTR, i);
        if (attr) {
          push('attr', attr);
          i += attr.length;
          continue;
        }
      }
    }
    // Markup outside tags: only comments and tags count; the rest is text.
    const usable = family === 'markup' && !inTag ? rules.slice(0, 2) : rules;
    for (const rule of usable) {
      const match = take(rule.re, i);
      if (!match) continue;
      if (family === 'markup' && rule.type === 'tag') inTag = !match.endsWith('>');
      push(rule.type, match);
      i += match.length;
      continue scan;
    }
    if (family === 'script' || family === 'shell') {
      const found = take(IDENT, i);
      if (found) {
        const word = family === 'script' ? found.replace(/-.*$/, '') : found;
        const after = text.slice(i + word.length).match(/^\s*(\S)/)?.[1];
        const before = lastMeaningful(tokens);
        let type: TokenType = 'plain';
        if ((family === 'script' ? SCRIPT_KEYWORDS : SHELL_KEYWORDS).has(word)) type = 'keyword';
        else if (after === '(') type = 'function';
        else if (family === 'script' && before?.text === '.') type = 'property';
        else if (family === 'shell' && /(?:^|[\n|;&])[ \t]*$/.test(text.slice(0, i))) type = 'function';
        else if (family === 'script' && /^[A-Z]/.test(word)) type = 'function';
        push(type, word);
        i += word.length;
        continue;
      }
    }
    push('plain', text[i]!);
    i += 1;
  }
  return tokens;
}

/** Tokens split into lines (a token spanning lines is cut at each newline). */
export function tokenLines(tokens: Token[]): Token[][] {
  const lines: Token[][] = [[]];
  for (const token of tokens) {
    const parts = token.text.split('\n');
    parts.forEach((part, index) => {
      if (index) lines.push([]);
      if (part) lines[lines.length - 1]!.push({ type: token.type, text: part });
    });
  }
  return lines;
}

/**
 * Write highlighted code into `target`: one [data-mk-code-line] per line, joined
 * by newline text nodes, so `target.textContent` is the code itself.
 */
export function renderCode(target: Element, code: string, language?: string, highlight: number[] = []) {
  const marked = new Set(highlight);
  const lines = tokenLines(tokenize(code, language));
  // A final newline ends the last line; it does not open an empty one (the text node stays).
  const trailing = lines.length > 1 && !lines[lines.length - 1]!.length;
  if (trailing) lines.pop();
  const nodes: Node[] = [];
  lines.forEach((line, index) => {
    if (index) nodes.push(document.createTextNode('\n'));
    const row = document.createElement('span');
    row.dataset.mkCodeLine = '';
    if (marked.has(index + 1)) row.dataset.mkHighlight = '';
    for (const token of line) {
      if (token.type === 'plain') {
        row.append(token.text);
        continue;
      }
      const span = document.createElement('span');
      span.dataset.mkToken = token.type;
      span.textContent = token.text;
      row.append(span);
    }
    nodes.push(row);
  });
  if (trailing) nodes.push(document.createTextNode('\n'));
  target.replaceChildren(...nodes);
}
