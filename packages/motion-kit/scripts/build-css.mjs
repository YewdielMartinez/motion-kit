// Concatenate tokens, entrance states and every recipe's CSS into dist/index.css.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkg = join(dirname(fileURLToPath(import.meta.url)), '..');
const registry = JSON.parse(readFileSync(join(pkg, 'registry.json'), 'utf8'));
const files = [
  ...registry.css,
  ...Object.values(registry.recipes).flatMap((recipe) => recipe.files.filter((file) => file.endsWith('.css'))),
];
const css = files.map((file) => `/* ${file} */\n${readFileSync(join(pkg, 'src', file), 'utf8').trim()}\n`).join('\n');
mkdirSync(join(pkg, 'dist'), { recursive: true });
writeFileSync(join(pkg, 'dist', 'index.css'), css);
console.log(`dist/index.css ← ${files.length} files`);
