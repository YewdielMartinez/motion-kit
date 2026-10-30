#!/usr/bin/env node
// motion-kit CLI — copy recipes, components, controls and themes (and the Claude skill)
// out of the installed package, and generate themes from a colour.
// No dependencies: it reads src/, registry.json and skills/ shipped inside the package.
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, posix, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PKG = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(PKG, 'src');
const registry = JSON.parse(readFileSync(join(PKG, 'registry.json'), 'utf8'));
const entries = registry.entries;
const THEME_IDS = readdirSync(join(SRC, 'css', 'themes'))
  .filter((file) => file.endsWith('.css'))
  .map((file) => file.slice(0, -4))
  .sort();

const argv = process.argv.slice(2);
const VALUE_FLAGS = new Set(['--dir', '--seed', '--out', '--variant']);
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
  out('  list                              Show recipes, components, controls and themes');
  out('  add <name...> [--react] [--elements]');
  out('                                    Copy recipes/components/controls and the core they use');
  out('        --dir <path>                Destination (default: src/motion-kit)');
  out('        --react                     Also copy the React hook / component');
  out('        --elements                  Also copy the custom element of each component');
  out('        --force                     Overwrite files that already exist');
  out('  add theme <id...>                 Copy theme stylesheets (css/themes/<id>.css)');
  out('  theme <id> --seed <#rrggbb>       Generate a Material 3 theme stylesheet from a colour');
  out('        --out <dir>                 Destination (default: src/styles)');
  out('        --variant <name>            tonal-spot (default), vibrant, expressive, neutral, content, fidelity, monochrome');
  out('  skill [--global] [--force]        Install the Claude Code skill into .claude/skills/ (or ~/.claude/skills/)');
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
function closure(start) {
  const seen = new Set();
  const queue = [...start];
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

const GROUPS = [
  ['recipe', 'Recipes'],
  ['component', 'Components (--elements, --react)'],
  ['controls', 'Controls'],
  ['effects', 'Effects'],
];

function list() {
  const width = Math.max(...Object.keys(entries).map((name) => name.length));
  for (const [kind, title] of GROUPS) {
    const group = Object.entries(entries).filter(([, entry]) => entry.kind === kind);
    if (!group.length) continue;
    out(`${title}:`);
    for (const [name, entry] of group) out(`  ${name.padEnd(width)}  ${entry.description}`);
    out();
  }
  out(`Themes (add theme <id>):`);
  out(`  ${THEME_IDS.join(', ')}`);
}

function copyInto(files) {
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
  return dir;
}

function addThemes(ids) {
  if (!ids.length) fail(`name at least one theme: ${THEME_IDS.join(', ')}`);
  const unknown = ids.filter((id) => !THEME_IDS.includes(id));
  if (unknown.length) fail(`unknown theme(s): ${unknown.join(', ')}\nAvailable: ${THEME_IDS.join(', ')}`);
  const dir = copyInto(ids.map((id) => `css/themes/${id}.css`));
  out();
  out('Next steps:');
  out(`  1. Import the stylesheets after the tokens, e.g. import './${posix.relative(process.cwd(), dir).split('\\').join('/')}/css/themes/${ids[0]}.css';`);
  out(`  2. Set <html data-mk-theme="${ids[0]}"> (or call setTheme('${ids[0]}') from theme/theme.ts).`);
}

function add() {
  if (names[0] === 'theme') return addThemes(names.slice(1));
  if (!names.length) fail('name at least one recipe or component. Run "motion-kit list".');
  const unknown = names.filter((name) => !entries[name]);
  if (unknown.length) {
    process.stderr.write(`motion-kit: unknown name(s): ${unknown.join(', ')}\nAvailable:\n`);
    list();
    process.exit(1);
  }
  // Requested entries plus what they require, transitively.
  const chosen = [];
  const visit = (name) => {
    if (chosen.includes(name)) return;
    for (const dep of entries[name].requires ?? []) visit(dep);
    chosen.push(name);
  };
  names.forEach(visit);

  const withReact = flags.has('--react');
  const withElements = flags.has('--elements');
  const start = [
    ...registry.css,
    ...chosen.flatMap((name) => {
      const entry = entries[name];
      return [
        ...entry.files,
        ...(withReact && entry.react ? [entry.react] : []),
        ...(withElements && entry.element ? [entry.element] : []),
      ];
    }),
  ];
  const files = closure(start);
  const dir = copyInto(files);
  const rel = posix.relative(process.cwd(), dir).split('\\').join('/');

  out();
  out('Next steps:');
  out(`  1. Install GSAP${withReact ? ' (and React)' : ''}: npm i gsap`);
  out('  2. Import the CSS once (tokens, default theme, base, entrance states, then each piece):');
  for (const file of files.filter((file) => file.endsWith('.css'))) out(`       import './${posix.join(rel, file)}';`);
  out('  3. Add MK_HEAD_SCRIPT (core/reduced.ts) inline in <head> to hide entrances until JS runs.');
  const components = chosen.filter((name) => entries[name].kind === 'component');
  if (withElements && components.length) {
    out('  4. Register the custom elements:');
    for (const name of components) {
      const pascal = name.replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase());
      out(`       import { define${pascal} } from './${posix.join(rel, entries[name].element.replace(/\.ts$/, ''))}'; define${pascal}();`);
    }
  }
  out('  Each folder has a README with markup and options.');
}

async function theme() {
  const [id] = names;
  const seed = flags.get('--seed');
  if (!id || !/^[a-z][a-z0-9-]*$/.test(id)) fail('usage: motion-kit theme <kebab-id> --seed "#rrggbb" [--out dir]');
  if (!seed || !/^#?[0-9a-f]{6}$/i.test(seed)) fail('--seed must be a colour like "#00e563"');
  let generate;
  try {
    generate = await import(pathToFileURL(join(PKG, 'dist', 'theme', 'generate.js')).href);
  } catch (error) {
    if (String(error?.message).includes('material-color-utilities')) {
      fail('the generator needs the optional peer: npm i -D @material/material-color-utilities@^0.3.0');
    }
    fail(`cannot load the generator (${error?.message ?? error}). Is the package built?`, 2);
  }
  const css = generate.themeCss(id, generate.generateTheme(seed, { variant: flags.get('--variant') }));
  const dir = resolve(process.cwd(), flags.get('--out') ?? 'src/styles');
  const target = join(dir, `${id}.css`);
  if (existsSync(target) && !flags.has('--force')) fail(`${target} already exists. Re-run with --force to replace it.`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(target, `/* Theme "${id}" generated by motion-kit from ${seed} (Material 3, ${flags.get('--variant') ?? 'tonal-spot'}). */\n${css}`);
  out(`Wrote ${target}`);
  out(`Import it after the motion-kit CSS and set <html data-mk-theme="${id}"> (or registerTheme('${id}') + setTheme('${id}')).`);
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
  case 'theme':
    await theme();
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
