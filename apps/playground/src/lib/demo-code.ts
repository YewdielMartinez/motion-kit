import * as kit from '@yewdiel21/motion-kit';
import * as react from '@yewdiel21/motion-kit/react';
import * as gl from '@yewdiel21/motion-kit/gl';
import { ELEMENTS } from '@yewdiel21/motion-kit/elements';
import { docsFor } from './readme';
import type { EntryKind } from './recipes';

const vanillaFiles = import.meta.glob<string>('../demos/*/Vanilla.astro', { query: '?raw', import: 'default', eager: true });
const reactFiles = import.meta.glob<string>('../demos/*/React.tsx', { query: '?raw', import: 'default', eager: true });

const PKG = '@yewdiel21/motion-kit';
const pascal = (value: string) => value.replace(/(^|-)([a-z0-9])/g, (_, __, c: string) => c.toUpperCase());

const ALIASES: Record<string, { factory?: string; react?: string; tag?: string }> = {
  toast: { factory: 'toast', react: 'Toaster, toast', tag: 'mk-toaster' },
};

export interface EntryCodeInfo {
  vanillaImport: string;
  reactImport: string;
  cliCommand: string;
  vanillaCode: string;
  vanillaLang: string;
  reactCode: string;
  reactLang: string;
  sourcePath: string | null;
  cssPath: string | null;
}

function cleanDemoSource(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  // Delegated 2-line showcase wrappers are replaced by the component's README examples.
  if (trimmed.length < 180 || /_shared\/(Control|Chart|Commerce|Scroll)Showcase/.test(trimmed)) return null;
  return trimmed
    .replace(/import\s+['"]\.\.\/_shared\/[^'"]+['"];?\r?\n?/g, '')
    .replace(/import\s+['"]\.\/demo\.css['"];?\r?\n?/g, '')
    .trim();
}

export function getEntryCodeInfo(name: string, kind: EntryKind): EntryCodeInfo {
  const Pascal = pascal(name);
  const alias = ALIASES[name] ?? {};
  const factory = alias.factory ?? `create${Pascal}`;
  const hook = `use${Pascal}`;
  const tag = alias.tag ?? `mk-${name}`;
  const reactExport = alias.react ?? (Pascal in react ? Pascal : hook in react ? hook : null);

  let vanillaImport = `import '${PKG}/css';`;
  if (factory in kit) vanillaImport = `import { ${factory} } from '${PKG}';`;
  else if (factory in gl) vanillaImport = `import { ${factory} } from '${PKG}/gl';`;
  else if (tag in ELEMENTS) vanillaImport = `import { defineElements } from '${PKG}/elements';`;
  else if (kind === 'recipe') vanillaImport = `import { autoInit } from '${PKG}/auto';`;

  const reactImport = reactExport
    ? `import { ${reactExport} } from '${PKG}/react';`
    : vanillaImport;

  const docs = docsFor(name);
  const allBlocks = [...docs.intro, ...docs.sections.flatMap(section => section.blocks)];
  const codeBlocks = allBlocks.filter((block): block is Extract<typeof block, { type: 'code' }> => block.type === 'code');

  const readmeVanilla =
    codeBlocks.find(block => ['html', 'astro'].includes(block.lang)) ??
    codeBlocks.find(block => ['ts', 'js'].includes(block.lang));
  const readmeReact =
    codeBlocks.find(block => ['tsx', 'jsx'].includes(block.lang)) ??
    codeBlocks.find(block => ['ts', 'js'].includes(block.lang));

  const demoVanilla = cleanDemoSource(vanillaFiles[`../demos/${name}/Vanilla.astro`]);
  const demoReact = cleanDemoSource(reactFiles[`../demos/${name}/React.tsx`]);

  const vanillaCode =
    readmeVanilla?.code ??
    demoVanilla ??
    `${vanillaImport}\nimport '${PKG}/css';\n\n// Inicializa ${name}`;
  const vanillaLang = readmeVanilla?.lang ?? 'html';

  const reactCode =
    readmeReact?.code ??
    demoReact ??
    `${reactImport}\nimport '${PKG}/css';`;
  const reactLang = readmeReact?.lang ?? 'tsx';

  const dir = docs.path ? docs.path.replace(/\/README\.md$/, '') : null;
  const cssPath = kind === 'component' ? `css/components/${name}.css` : kind === 'controls' || kind === 'effects' ? `css/${kind}` : dir ? `${dir}/${name}.css` : null;

  return {
    vanillaImport,
    reactImport,
    cliCommand: `npx ${PKG} add ${name} --react --elements`,
    vanillaCode,
    vanillaLang,
    reactCode,
    reactLang,
    sourcePath: dir,
    cssPath,
  };
}

