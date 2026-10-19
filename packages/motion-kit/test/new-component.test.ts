// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterAll, describe, expect, test } from 'vitest';
import { checkRegistry } from '../scripts/registry-check.mjs';

const pkg = resolve(__dirname, '..');
const script = join(pkg, 'scripts', 'new-component.mjs');
const work = mkdtempSync(join(pkg, '.tmp-new-'));
afterAll(() => rmSync(work, { recursive: true, force: true }));

const copy = join(work, 'pkg');
const playground = join(work, 'pg');
cpSync(join(pkg, 'src'), join(copy, 'src'), { recursive: true });
cpSync(join(pkg, 'registry.json'), join(copy, 'registry.json'));
cpSync(join(pkg, 'package.json'), join(copy, 'package.json'));
mkdirSync(join(copy, 'test', 'components'), { recursive: true });
mkdirSync(playground);

const run = (...args: string[]) =>
  spawnSync(process.execPath, [script, ...args, '--pkg', copy, '--playground', playground], { encoding: 'utf8' });

describe('pnpm new component', () => {
  test('scaffolds the template, registers it and keeps the registry valid', () => {
    const result = run('component', 'demo-card');
    expect(result.status, result.stderr).toBe(0);
    for (const file of ['engine.ts', 'demo-card.css', 'element.ts', 'react.tsx', 'README.md']) {
      expect(existsSync(join(copy, 'src', 'components', 'demo-card', file)), file).toBe(true);
    }
    expect(existsSync(join(copy, 'test', 'components', 'demo-card.test.ts'))).toBe(true);
    expect(existsSync(join(playground, 'src', 'demos', 'demo-card', 'Vanilla.astro'))).toBe(true);
    expect(existsSync(join(playground, 'src', 'demos', 'demo-card', 'React.tsx'))).toBe(true);

    const registry = JSON.parse(readFileSync(join(copy, 'registry.json'), 'utf8'));
    const version = JSON.parse(readFileSync(join(copy, 'package.json'), 'utf8')).version as string;
    const [major, minor] = version.split('.').map(Number);
    expect(registry.entries['demo-card']).toMatchObject({ kind: 'component', since: `${major}.${minor! + 1}.0` });
    expect(checkRegistry(copy)).toEqual([]);

    expect(readFileSync(join(copy, 'src', 'elements', 'index.ts'), 'utf8')).toContain("'mk-demo-card': MkDemoCardElement,");
    expect(readFileSync(join(copy, 'src', 'react', 'index.ts'), 'utf8')).toContain('DemoCard');
    expect(readFileSync(join(copy, 'src', 'index.ts'), 'utf8')).toContain('createDemoCard');
  });

  test('refuses an existing name and a name that is not kebab-case', () => {
    expect(run('component', 'demo-card').status).toBe(1);
    expect(run('component', 'Foo_Bar').status).toBe(1);
  });
});
