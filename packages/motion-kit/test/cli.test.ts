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

describe('motion-kit list', () => {
  test('groups entries by kind and lists the themes', () => {
    const result = run('list');
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toMatch(/Recipes:[\s\S]*tabs[\s\S]*Components[\s\S]*theme-picker[\s\S]*Controls:[\s\S]*controls[\s\S]*Themes/);
    expect(result.stdout).toContain('neogreen');
    expect(result.stdout).toMatch(/Effects:[\s\S]*effects/);
  });
});

describe('motion-kit add (v0.2)', () => {
  test('a component with --react --elements brings its engine, theme runtime and element, and compiles', () => {
    const result = run('add', 'theme-picker', '--react', '--elements', '--dir', 'mk2');
    expect(result.status, result.stderr).toBe(0);
    for (const file of [
      'components/theme-picker/engine.ts',
      'components/theme-picker/theme-picker.css',
      'components/theme-picker/element.ts',
      'components/theme-picker/react.tsx',
      'theme/theme.ts',
      'theme/presets.ts',
      'elements/base.ts',
      'motion/entrances.ts',
      'css/default-theme.css',
      'css/base.css',
    ]) {
      expect(existsSync(join(work, 'mk2', file)), file).toBe(true);
    }
    expect(result.stdout).toContain('defineThemePicker');
    writeFileSync(
      join(work, 'tsconfig.mk2.json'),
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
        include: ['mk2'],
      }),
    );
    const tsc = join(pkg, 'node_modules', 'typescript', 'bin', 'tsc');
    expect(() => execFileSync(process.execPath, [tsc, '-p', join(work, 'tsconfig.mk2.json')], { encoding: 'utf8' })).not.toThrow();
  });

  test('add menu brings the dialog it requires, the surface engines and compiles', () => {
    const result = run('add', 'menu', 'toast', '--react', '--elements', '--dir', 'mk5');
    expect(result.status, result.stderr).toBe(0);
    for (const file of [
      'components/menu/engine.ts',
      'components/menu/menu.css',
      'components/dialog/engine.ts',
      'components/dialog/dialog.css',
      'components/dialog/react.tsx',
      'components/icons.ts',
      'components/toast/store.ts',
      'motion/morph.ts',
      'motion/liquid.ts',
      'motion/drag-dismiss.ts',
      'motion/floating.ts',
      'core/channels.ts',
    ]) {
      expect(existsSync(join(work, 'mk5', file)), file).toBe(true);
    }
    expect(result.stdout).toContain('defineMenu');
    expect(result.stdout).toContain('defineDialog');
    writeFileSync(
      join(work, 'tsconfig.mk5.json'),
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
        include: ['mk5'],
      }),
    );
    const tsc = join(pkg, 'node_modules', 'typescript', 'bin', 'tsc');
    expect(() => execFileSync(process.execPath, [tsc, '-p', join(work, 'tsconfig.mk5.json')], { encoding: 'utf8' })).not.toThrow();
  });

  test('add chat steps nav sortable (v0.4) bring the background they require, nothing of dialog, and compile', () => {
    const result = run('add', 'chat', 'steps', 'nav', 'sortable', '--react', '--elements', '--dir', 'mk6');
    expect(result.status, result.stderr).toBe(0);
    for (const file of [
      'components/chat/engine.ts',
      'components/chat/chat.css',
      'components/chat/react.tsx',
      'components/chat-background/engine.ts',
      'components/chat-background/audio.ts',
      'components/chat-background/chat-background.css',
      'components/icon.tsx',
      'components/steps/element.ts',
      'components/nav/nav.css',
      'recipes/sortable/create-sortable.ts',
      'recipes/sortable/sortable.css',
      'react/use-sortable.ts',
      'motion/layout.ts',
    ]) {
      expect(existsSync(join(work, 'mk6', file)), file).toBe(true);
    }
    expect(existsSync(join(work, 'mk6', 'components/dialog/engine.ts'))).toBe(false);
    writeFileSync(
      join(work, 'tsconfig.mk6.json'),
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
        include: ['mk6'],
      }),
    );
    const tsc = join(pkg, 'node_modules', 'typescript', 'bin', 'tsc');
    expect(() => execFileSync(process.execPath, [tsc, '-p', join(work, 'tsconfig.mk6.json')], { encoding: 'utf8' })).not.toThrow();
  });

  test('add effects --react brings the CSS, animate/leave/confetti, Frost and compiles', () => {
    const result = run('add', 'effects', '--react', '--dir', 'mk7');
    expect(result.status, result.stderr).toBe(0);
    for (const file of [
      'css/effects/anim.css',
      'css/effects/frost.css',
      'motion/effects.ts',
      'motion/confetti.ts',
      'react/frost.tsx',
      'core/timing.ts',
      'core/reduced.ts',
    ]) {
      expect(existsSync(join(work, 'mk7', file)), file).toBe(true);
    }
    writeFileSync(
      join(work, 'tsconfig.mk7.json'),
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
        include: ['mk7'],
      }),
    );
    const tsc = join(pkg, 'node_modules', 'typescript', 'bin', 'tsc');
    expect(() => execFileSync(process.execPath, [tsc, '-p', join(work, 'tsconfig.mk7.json')], { encoding: 'utf8' })).not.toThrow();
  });

  test('add v0.6 recipes and the cursor (with the glass it requires) compile', () => {
    const result = run('add', 'mask-text', 'text-roll', 'depth-grid', 'marquee', 'cursor', '--react', '--elements', '--dir', 'mk8');
    expect(result.status, result.stderr).toBe(0);
    for (const file of [
      'recipes/mask-text/create-mask-text.ts',
      'recipes/text-roll/text-roll.css',
      'recipes/depth-grid/create-depth-grid.ts',
      'core/scroll-track.ts',
      'react/use-marquee.ts',
      'components/cursor/engine.ts',
      'components/cursor/element.ts',
      'css/controls/glass.css',
    ]) {
      expect(existsSync(join(work, 'mk8', file)), file).toBe(true);
    }
    writeFileSync(
      join(work, 'tsconfig.mk8.json'),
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
        include: ['mk8'],
      }),
    );
    const tsc = join(pkg, 'node_modules', 'typescript', 'bin', 'tsc');
    expect(() => execFileSync(process.execPath, [tsc, '-p', join(work, 'tsconfig.mk8.json')], { encoding: 'utf8' })).not.toThrow();
  });

  test('add the iyo.ai pieces (island, card-dock, snap-strip, fill-text, particle-hero) compile', () => {
    const result = run('add', 'island', 'card-dock', 'snap-strip', 'fill-text', 'particle-hero', '--react', '--elements', '--dir', 'mk9');
    expect(result.status, result.stderr).toBe(0);
    for (const file of [
      'components/island/engine.ts',
      'components/island/island.css',
      'components/island/element.ts',
      'components/island/react.tsx',
      'recipes/card-dock/card-dock.css',
      'recipes/snap-strip/create-snap-strip.ts',
      'recipes/fill-text/create-fill-text.ts',
      'gl/particle-hero/shaders.ts',
      'gl/particle-hero/particle-hero.css',
      'react/use-particle-hero.ts',
      'core/scroll-track.ts',
    ]) {
      expect(existsSync(join(work, 'mk9', file)), file).toBe(true);
    }
    writeFileSync(
      join(work, 'tsconfig.mk9.json'),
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
        include: ['mk9'],
      }),
    );
    const tsc = join(pkg, 'node_modules', 'typescript', 'bin', 'tsc');
    expect(() => execFileSync(process.execPath, [tsc, '-p', join(work, 'tsconfig.mk9.json')], { encoding: 'utf8' })).not.toThrow();
  });

  test('add v0.8 collections and v0.9 shaders copies their dependencies and compiles', () => {
    const result = run('add', 'ticket-menu', 'infinite-reel', 'repel-bento', 'rotator', 'drag-ruler', 'dock-pill', 'liquid-blend', 'matcap', 'shader-grain', 'shader-blur', '--react', '--elements', '--dir', 'mk10');
    expect(result.status, result.stderr).toBe(0);
    for (const file of ['components/menu/engine.ts', 'components/menu/element.ts', 'recipes/infinite-reel/create-infinite-reel.ts', 'react/use-drag-ruler.ts', 'gl/shared/create-shader-effect.ts', 'gl/shared/shaders.ts', 'gl/shared/shader.css', 'gl/liquid-blend/shader.ts']) {
      expect(existsSync(join(work, 'mk10', file)), file).toBe(true);
    }
    writeFileSync(join(work, 'tsconfig.mk10.json'), JSON.stringify({
      compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', lib: ['DOM', 'DOM.Iterable', 'ES2022'], jsx: 'react-jsx', strict: true, noEmit: true, skipLibCheck: true },
      include: ['mk10'],
    }));
    const tsc = join(pkg, 'node_modules', 'typescript', 'bin', 'tsc');
    expect(() => execFileSync(process.execPath, [tsc, '-p', join(work, 'tsconfig.mk10.json')], { encoding: 'utf8' })).not.toThrow();
  });

  test('add theme copies stylesheets; unknown themes exit with 1', () => {
    expect(run('add', 'theme', 'neogreen', 'pink', '--dir', 'mk3').status).toBe(0);
    expect(existsSync(join(work, 'mk3', 'css/themes/neogreen.css'))).toBe(true);
    expect(existsSync(join(work, 'mk3', 'css/themes/pink.css'))).toBe(true);
    expect(run('add', 'theme', 'nope', '--dir', 'mk3').status).toBe(1);
  });

  test('add controls copies the control stylesheets', () => {
    expect(run('add', 'controls', '--dir', 'mk4').status).toBe(0);
    expect(existsSync(join(work, 'mk4', 'css/controls/button.css'))).toBe(true);
    expect(existsSync(join(work, 'mk4', 'css/controls/segmented.css'))).toBe(true);
  });
});

describe.skipIf(!existsSync(join(pkg, 'dist', 'theme', 'generate.js')))('motion-kit theme', () => {
  test('writes a generated theme stylesheet', () => {
    const result = run('theme', 'marca', '--seed', '#00e563', '--out', 'out');
    expect(result.status, result.stderr).toBe(0);
    const css = readFileSync(join(work, 'out', 'marca.css'), 'utf8');
    expect(css).toContain('[data-mk-theme="marca"] {');
    expect(css).toContain('--md-sys-color-primary:');
    expect(run('theme', 'marca', '--seed', 'green').status).toBe(1);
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
