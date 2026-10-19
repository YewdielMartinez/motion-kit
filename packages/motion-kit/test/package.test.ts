// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from 'vitest';

test('npm package includes its README, entry points and every registry source', () => {
  const directory = resolve(__dirname, '..');
  const manifest = JSON.parse(readFileSync(resolve(directory, 'package.json'), 'utf8'));
  const registry = JSON.parse(readFileSync(resolve(directory, 'registry.json'), 'utf8'));
  const command = process.platform === 'win32' ? process.env.ComSpec ?? 'cmd.exe' : 'npm';
  const args = process.platform === 'win32' ? ['/d', '/s', '/c', 'npm pack --dry-run --ignore-scripts --json'] : ['pack', '--dry-run', '--ignore-scripts', '--json'];
  const result = spawnSync(command, args, {
    cwd: directory,
    encoding: 'utf8',
    timeout: 30000,
  });
  expect(result.status, result.stderr).toBe(0);
  const [packed] = JSON.parse(result.stdout);
  const files = new Set<string>(packed.files.map((file: { path: string }) => file.path));
  expect(packed.name).toBe(manifest.name);
  expect(packed.version).toBe(manifest.version);
  expect(manifest.publishConfig).toEqual({ registry: 'https://registry.npmjs.org/', access: 'public' });
  for (const file of ['README.md', 'NOTICE', 'package.json', 'registry.json', 'css.d.ts', manifest.bin['motion-kit']]) {
    expect(files.has(file), file).toBe(true);
  }
  for (const entry of Object.values(manifest.exports) as Array<string | Record<string, string>>) {
    for (const target of typeof entry === 'string' ? [entry] : Object.values(entry)) {
      if (!target.includes('*')) expect(files.has(target.replace(/^\.\//, '')), target).toBe(true);
    }
  }
  for (const entry of Object.values(registry.entries) as Array<{ files: string[]; react?: string; element?: string }>) {
    for (const file of [...entry.files, entry.react, entry.element].filter(Boolean)) expect(files.has(`src/${file}`), file).toBe(true);
  }
  expect([...files].some((file) => /(^|\/)(node_modules|test|\.env|REA - )/.test(file))).toBe(false);
}, 40000);
