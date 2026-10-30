// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join, resolve, sep } from 'node:path';
import { afterAll, expect, test } from 'vitest';

const pkg = resolve(__dirname, '..');
const work = mkdtempSync(join(pkg, '.tmp-cli-reference-'));
afterAll(() => {
  if (resolve(work).startsWith(pkg + sep) && basename(work).startsWith('.tmp-cli-reference-')) rmSync(work, { recursive: true, force: true });
});
const add = (directory: string, ...names: string[]) => spawnSync(process.execPath, [join(pkg, 'bin/motion-kit.mjs'), 'add', ...names, '--dir', directory], { encoding: 'utf8' });

test('vanilla dock and trailer copies keep React optional', () => {
  const directory = join(work, 'vanilla');
  const result = add(directory, 'studio-dock', 'trailer');
  expect(result.status, result.stderr).toBe(0);
  expect(existsSync(join(directory, 'react'))).toBe(false);
  expect(existsSync(join(directory, 'components/studio-dock/engine.ts'))).toBe(true);
  expect(existsSync(join(directory, 'components/trailer/engine.ts'))).toBe(true);
});

test('all reference entries copy with React/elements and compile without rewriting imports', () => {
  const directory = join(work, 'complete');
  const names = ['joined-cta', 'quantity', 'image-zoom', 'font-cycle', 'thumbnail-nav', 'action-button', 'film-hero', 'trailer', 'studio-dock', 'editorial-reveal', 'pagination', 'hover-card', 'input-otp'];
  const result = add(directory, ...names, '--react', '--elements');
  expect(result.status, result.stderr).toBe(0);
  expect(existsSync(join(directory, 'react/use-studio-dock.ts'))).toBe(true);
  expect(existsSync(join(directory, 'react/use-trailer.ts'))).toBe(true);
  writeFileSync(join(directory, 'tsconfig.json'), JSON.stringify({ compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', jsx: 'react-jsx', strict: true, skipLibCheck: true, noEmit: true }, include: ['**/*.ts', '**/*.tsx'] }));
  const tsc = join(pkg, 'node_modules/typescript/bin/tsc');
  const checked = spawnSync(process.execPath, [tsc, '--project', directory], { encoding: 'utf8', timeout: 25000 });
  expect(checked.status, checked.stdout + checked.stderr).toBe(0);
}, 30000);

test('reusable UI entries copy with their surfaces and steps, React and elements, and compile', () => {
  const directory = join(work, 'reusable-ui');
  const names = ['attachment', 'skeleton', 'questionnaire', 'code-block', 'context-menu', 'drawer', 'link-preview', 'progress', 'range-slider', 'chart'];
  const result = add(directory, ...names, '--react', '--elements');
  expect(result.status, result.stderr).toBe(0);
  for (const dependency of ['menu', 'dialog', 'steps', 'hover-card']) expect(existsSync(join(directory, `components/${dependency}/engine.ts`)), dependency).toBe(true);
  expect(existsSync(join(directory, 'motion/sheet.ts'))).toBe(true);
  writeFileSync(join(directory, 'tsconfig.json'), JSON.stringify({ compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', jsx: 'react-jsx', strict: true, skipLibCheck: true, noEmit: true }, include: ['**/*.ts', '**/*.tsx'] }));
  const tsc = join(pkg, 'node_modules/typescript/bin/tsc');
  const checked = spawnSync(process.execPath, [tsc, '--project', directory], { encoding: 'utf8', timeout: 25000 });
  expect(checked.status, checked.stdout + checked.stderr).toBe(0);
}, 30000);

test('microinteraction entries copy with their helpers, React and elements, and compile', () => {
  const directory = join(work, 'micro');
  const names = ['credit-card', 'command-search', 'hold-confirm', 'image-preview', 'like-button', 'notification-bell', 'password-strength', 'scratch-card', 'star-rating', 'swipe-actions'];
  const result = add(directory, ...names, '--react', '--elements');
  expect(result.status, result.stderr).toBe(0);
  for (const helper of ['components/credit-card/card.ts', 'components/command-search/match.ts', 'components/password-strength/score.ts', 'motion/micro.ts', 'core/dates.ts'])
    expect(existsSync(join(directory, helper)), helper).toBe(true);
  writeFileSync(join(directory, 'tsconfig.json'), JSON.stringify({ compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', jsx: 'react-jsx', strict: true, skipLibCheck: true, noEmit: true }, include: ['**/*.ts', '**/*.tsx'] }));
  const tsc = join(pkg, 'node_modules/typescript/bin/tsc');
  const checked = spawnSync(process.execPath, [tsc, '--project', directory], { encoding: 'utf8', timeout: 25000 });
  expect(checked.status, checked.stdout + checked.stderr).toBe(0);
}, 30000);

test('color, date and time entries copy with their core helpers and required entries, and compile', () => {
  const directory = join(work, 'color-date-time');
  const names = ['color-slider', 'color-area', 'color-field', 'color-picker', 'time-field', 'range-calendar', 'date-range-picker'];
  const result = add(directory, ...names, '--react', '--elements');
  expect(result.status, result.stderr).toBe(0);
  for (const file of ['core/color.ts', 'core/segments.ts', 'core/segment-field.ts', 'core/date-range.ts', 'components/dialog/engine.ts'])
    expect(existsSync(join(directory, file)), file).toBe(true);
  writeFileSync(join(directory, 'tsconfig.json'), JSON.stringify({ compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', jsx: 'react-jsx', strict: true, skipLibCheck: true, noEmit: true }, include: ['**/*.ts', '**/*.tsx'] }));
  const tsc = join(pkg, 'node_modules/typescript/bin/tsc');
  const checked = spawnSync(process.execPath, [tsc, '--project', directory], { encoding: 'utf8', timeout: 25000 });
  expect(checked.status, checked.stdout + checked.stderr).toBe(0);
}, 30000);

test('0.14 components copy with their parts and helpers, and compile', () => {
  const directory = join(work, 'app-components');
  const names = [
    'tooltip', 'popover', 'loading-button', 'breadcrumb', 'empty-state', 'stat-card', 'chart-tooltip',
    'multi-select', 'tag-input', 'date-time-picker', 'filter-builder',
    'timeline', 'activity-feed', 'tree-view', 'file-explorer', 'json-viewer', 'virtual-list',
    'resizable-panel', 'split-view', 'data-table', 'editable-table', 'rich-text-editor',
  ];
  const result = add(directory, ...names, '--react', '--elements');
  expect(result.status, result.stderr).toBe(0);
  for (const file of [
    'core/position.ts', 'core/chips.ts', 'core/listbox.ts', 'core/filter.ts', 'core/tree.ts', 'core/relative-time.ts', 'core/files.ts', 'core/virtual.ts', 'core/mark.ts',
    'components/dialog/engine.ts', 'components/menu/engine.ts', 'components/tree-view/engine.ts', 'components/breadcrumb/engine.ts', 'components/data-table/engine.ts',
  ])
    expect(existsSync(join(directory, file)), file).toBe(true);
  writeFileSync(join(directory, 'tsconfig.json'), JSON.stringify({ compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', jsx: 'react-jsx', strict: true, skipLibCheck: true, noEmit: true }, include: ['**/*.ts', '**/*.tsx'] }));
  const tsc = join(pkg, 'node_modules/typescript/bin/tsc');
  const checked = spawnSync(process.execPath, [tsc, '--project', directory], { encoding: 'utf8', timeout: 60000 });
  expect(checked.status, checked.stdout + checked.stderr).toBe(0);
}, 90000);
