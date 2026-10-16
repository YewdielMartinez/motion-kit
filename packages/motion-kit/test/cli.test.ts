// @vitest-environment node
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterAll, describe, expect, test } from 'vitest';

const pkg = resolve(__dirname, '..');
const bin = join(pkg, 'bin', 'motion-kit.mjs');
// Inside the package so the copied files resolve gsap/react from its node_modules.
const work = mkdtempSync(join(pkg, '.tmp-cli-'));
afterAll(() => rmSync(work, { recursive: true, force: true }));

const run = (...args: string[]) => spawnSync(process.execPath, [bin, ...args], { cwd: work, encoding: 'utf8' });

describe('motion-kit add', () => {
  test('copies the recipe, only the core it imports, the CSS and the React hook', () => {
    const result = run('add', 'curved-carousel', '--react', '--dir', 'mk');
    expect(result.status, result.stderr).toBe(0);
    const files = [
      'core/gsap.ts',
      'core/loop.ts',
      'core/math.ts',
      'core/reduced.ts',
      'core/scope.ts',
      'core/types.ts',
      'recipes/curved-carousel/create-curved-carousel.ts',
      'recipes/curved-carousel/carousel-math.ts',
      'recipes/curved-carousel/curved-carousel.css',
      'recipes/curved-carousel/README.md',
      'react/use-recipe.ts',
      'react/use-curved-carousel.ts',
      'css/tokens.css',
      'css/states.css',
    ];
    for (const file of files) expect(existsSync(join(work, 'mk', file)), file).toBe(true);
    // The carousel does not use the spring or the pointer tracker.
    expect(existsSync(join(work, 'mk', 'core/spring.ts'))).toBe(false);
    expect(existsSync(join(work, 'mk', 'core/pointer.ts'))).toBe(false);
  });

  test('the copied code type-checks without touching imports', () => {
    writeFileSync(
      join(work, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          target: 'ES2022',
          module: 'ESNext',
          moduleResolution: 'Bundler',
          lib: ['DOM', 'DOM.Iterable', 'ES2022'],
          jsx: 'react-jsx',
          strict: true,
          noEmit: true,
          skipLibCheck: true,
        },
        include: ['mk'],
      }),
    );
    const tsc = join(pkg, 'node_modules', 'typescript', 'bin', 'tsc');
    expect(() => execFileSync(process.execPath, [tsc, '-p', work], { encoding: 'utf8' })).not.toThrow();
  });

  test('refuses to overwrite without --force', () => {
    const file = join(work, 'mk', 'core/math.ts');
    writeFileSync(file, '// edited by me\n');
    const again = run('add', 'curved-carousel', '--dir', 'mk');
    expect(again.status).toBe(1);
    expect(readFileSync(file, 'utf8')).toBe('// edited by me\n');
    expect(run('add', 'curved-carousel', '--dir', 'mk', '--force').status).toBe(0);
    expect(readFileSync(file, 'utf8')).not.toBe('// edited by me\n');
  });

  test('unknown recipes exit with 1 and list the available ones', () => {
    const result = run('add', 'nope');
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('curved-carousel');
  });
});

describe('motion-kit skill', () => {
  test('installs SKILL.md into .claude/skills/motion-kit', () => {
    const result = run('skill');
    expect(result.status, result.stderr).toBe(0);
    expect(existsSync(join(work, '.claude', 'skills', 'motion-kit', 'SKILL.md'))).toBe(true);
    expect(run('skill').status).toBe(1);
  });
});
