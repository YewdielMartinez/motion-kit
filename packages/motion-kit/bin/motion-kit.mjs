#!/usr/bin/env node
// motion-kit CLI — copy recipes (and the Claude skill) out of the installed package.
// No dependencies: it reads src/, registry.json and skills/ shipped inside the package.
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PKG = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(PKG, 'src');
const registry = JSON.parse(readFileSync(join(PKG, 'registry.json'), 'utf8'));
const recipeNames = Object.keys(registry.recipes);

const argv = process.argv.slice(2);
const VALUE_FLAGS = new Set(['--dir']);
const flags = new Map();
const positional = [];
for (let i = 0; i < argv.length; i++) {
  const arg = argv[i];
  if (arg.startsWith('--')) {
    const [name, inline] = arg.split('=');
    if (VALUE_FLAGS.has(name)) flags.set(name, inline ?? argv[++i]);
    else flags.set(name, true);
  } else positional.push(arg);
}
const [command, ...names] = positional;

const out = (line = '') => process.stdout.write(`${line}\n`);
const fail = (message, code = 1) => {
  process.stderr.write(`motion-kit: ${message}\n`);
  process.exit(code);
};

function help() {
  out('Usage: motion-kit <command> [options]');
  out();
  out('  list                         Show the available recipes');
  out('  add <recipe...> [--react]    Copy recipes and the core they use into your project');
  out('        --dir <path>           Destination (default: src/motion-kit)');
  out('        --react                Also copy the React hook of each recipe');
  out('        --force                Overwrite files that already exist');
  out('  skill [--global] [--force]   Install the Claude Code skill into .claude/skills/ (or ~/.claude/skills/)');
}

// Relative imports only (by design): from './x', from '../../core/x', import './x'
const IMPORT_RE = /(?:import|export)\s[^'"]*?from\s*['"](\.{1,2}\/[^'"]+)['"]|import\s*['"](\.{1,2}\/[^'"]+)['"]/g;

function resolveImport(fromFile, spec) {
  const base = posix.normalize(posix.join(posix.dirname(fromFile), spec));
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`]) {
    const full = join(SRC, candidate);
    if (existsSync(full) && statSync(full).isFile()) return candidate;
  }
  return null;
}

/** Entry files plus every source file they import, transitively. */
function closure(entries) {
  const seen = new Set();
  const queue = [...entries];
  while (queue.length) {
    const file = queue.shift();
    if (seen.has(file)) continue;
    if (!existsSync(join(SRC, file))) fail(`missing source file ${file} (broken package?)`, 2);
    seen.add(file);
    if (!/\.tsx?$/.test(file)) continue;
    const code = readFileSync(join(SRC, file), 'utf8');
    for (const match of code.matchAll(IMPORT_RE)) {
      const spec = match[1] ?? match[2];
      const resolved = resolveImport(file, spec);
      if (!resolved) fail(`cannot resolve "${spec}" from ${file}`, 2);
      queue.push(resolved);
    }
  }
  return [...seen].filter((file) => !/\.test\.tsx?$/.test(file)).sort();
}

function list() {
  const width = Math.max(...recipeNames.map((name) => name.length));
  for (const name of recipeNames) out(`  ${name.padEnd(width)}  ${registry.recipes[name].description}`);
}

function add() {
  if (!names.length) fail('name at least one recipe. Run "motion-kit list".');
  const unknown = names.filter((name) => !registry.recipes[name]);
  if (unknown.length) {
    process.stderr.write(`motion-kit: unknown recipe(s): ${unknown.join(', ')}\nAvailable:\n`);
    list();
    process.exit(1);
  }
  const withReact = flags.has('--react');
  const entries = [
    ...registry.css,
    ...names.flatMap((name) => {
      const recipe = registry.recipes[name];
      return [...recipe.files, ...(withReact && recipe.react ? [recipe.react] : [])];
    }),
  ];
  const files = closure(entries);
  const dir = resolve(process.cwd(), flags.get('--dir') ?? 'src/motion-kit');
  const existing = files.filter((file) => existsSync(join(dir, file)));
  if (existing.length && !flags.has('--force')) {
    fail(`these files already exist in ${dir}:\n  ${existing.join('\n  ')}\nRe-run with --force to overwrite them.`);
  }
  for (const file of files) {
    const target = join(dir, file);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(SRC, file), target);
  }
  out(`Copied ${files.length} files into ${dir}:`);
  for (const file of files) out(`  ${file}`);
  out();
  out('Next steps:');
  out(`  1. Install GSAP${withReact ? ' (and React)' : ''}: npm i gsap`);
  const css = files.filter((file) => file.endsWith('.css'));
  out(`  2. Import the CSS once (tokens, entrance states, recipe styles):`);
  for (const file of css) out(`       import './${posix.join(posix.relative(process.cwd(), dir).split('\\').join('/'), file)}';`);
  out('  3. Add MK_HEAD_SCRIPT (core/reduced.ts) inline in <head> to hide entrances until JS runs.');
  out('  Each recipe folder has a README with markup and options.');
}

function skill() {
  const source = join(PKG, 'skills', 'motion-kit');
  if (!existsSync(source)) fail('skill files are missing from the package', 2);
  const base = flags.has('--global') ? join(homedir(), '.claude') : join(process.cwd(), '.claude');
  const target = join(base, 'skills', 'motion-kit');
  if (existsSync(target) && !flags.has('--force')) fail(`${target} already exists. Re-run with --force to replace it.`);
  cpSync(source, target, { recursive: true, force: true });
  out(`Installed the motion-kit skill in ${target}`);
}

switch (command) {
  case 'list':
    list();
    break;
  case 'add':
    add();
    break;
  case 'skill':
    skill();
    break;
  case undefined:
  case 'help':
    help();
    break;
  default:
    help();
    process.exit(1);
}
