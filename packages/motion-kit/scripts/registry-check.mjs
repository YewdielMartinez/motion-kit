// Validate registry.json against the files under src/. Used by the registry test
// and by `pnpm new component` (a new component must leave the registry valid).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const KINDS = ['recipe', 'component', 'controls', 'effects'];
const SEMVER = /^\d+\.\d+\.\d+$/;

/** Files every component folder must have (the template). */
export const componentFiles = (name) => [
  `components/${name}/engine.ts`,
  `components/${name}/${name}.css`,
  `components/${name}/element.ts`,
  `components/${name}/react.tsx`,
  `components/${name}/README.md`,
];

/** @returns {string[]} problems found; empty when the registry is valid. */
export function checkRegistry(pkgDir) {
  const errors = [];
  const src = join(pkgDir, 'src');
  const registry = JSON.parse(readFileSync(join(pkgDir, 'registry.json'), 'utf8'));
  const has = (file) => existsSync(join(src, file));

  if (registry.version !== 2) errors.push(`registry version must be 2 (got ${registry.version})`);
  for (const file of registry.css ?? []) if (!has(file)) errors.push(`css: missing ${file}`);

  const entries = registry.entries ?? {};
  for (const [name, entry] of Object.entries(entries)) {
    const at = `entries.${name}`;
    if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) errors.push(`${at}: name must be kebab-case`);
    if (!KINDS.includes(entry.kind)) errors.push(`${at}: kind must be one of ${KINDS.join(', ')}`);
    if (!entry.description) errors.push(`${at}: missing description`);
    if (!SEMVER.test(entry.since ?? '')) errors.push(`${at}: since must be a version like 0.2.0`);
    if (!Array.isArray(entry.files) || !entry.files.length) errors.push(`${at}: files must list at least one file`);
    for (const file of entry.files ?? []) if (!has(file)) errors.push(`${at}: missing ${file}`);
    for (const key of ['react', 'element']) if (entry[key] && !has(entry[key])) errors.push(`${at}: missing ${entry[key]}`);
    for (const dep of entry.requires ?? []) if (!entries[dep]) errors.push(`${at}: requires unknown entry "${dep}"`);
    if (entry.kind === 'component') {
      for (const file of componentFiles(name)) if (!has(file)) errors.push(`${at}: component is missing ${file}`);
      if (entry.element !== `components/${name}/element.ts`) errors.push(`${at}: element must be components/${name}/element.ts`);
      if (entry.react !== `components/${name}/react.tsx`) errors.push(`${at}: react must be components/${name}/react.tsx`);
    }
  }
  return errors;
}
