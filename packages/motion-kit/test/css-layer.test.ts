// @vitest-environment node
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { LAYER, layered, layeredPath } from '../scripts/css-layer.mjs';

const dist = resolve(__dirname, '..', 'dist');

describe('layered stylesheets', () => {
  test('a sheet goes inside @layer motion-kit unchanged', () => {
    expect(LAYER).toBe('motion-kit');
    expect(layered('  .a { color: red; }\n')).toBe('@layer motion-kit {\n.a { color: red; }\n}\n');
  });

  test('a sheet with @import is refused (it cannot live in a layer block)', () => {
    expect(() => layered("@import url('x.css');\n.a {}")).toThrow(/@import/);
  });

  test('index.css goes to css/layered.css, every other sheet under css/layered/', () => {
    expect(layeredPath('index.css')).toBe('css/layered.css');
    expect(layeredPath('css/tokens.css')).toBe('css/layered/tokens.css');
    expect(layeredPath('css/components/stepper.css')).toBe('css/layered/components/stepper.css');
    expect(layeredPath('css/themes/oled.css')).toBe('css/layered/themes/oled.css');
    expect(() => layeredPath('other.css')).toThrow();
  });

  test.skipIf(!existsSync(resolve(dist, 'css', 'layered.css')))('the build ships a layered copy of every sheet but fonts', () => {
    const plain = readFileSync(resolve(dist, 'index.css'), 'utf8');
    expect(readFileSync(resolve(dist, 'css', 'layered.css'), 'utf8')).toBe(layered(plain));
    for (const folder of ['components', 'themes']) {
      for (const file of readdirSync(resolve(dist, 'css', folder))) {
        const copy = resolve(dist, 'css', 'layered', folder, file);
        expect(existsSync(copy), `${folder}/${file}`).toBe(true);
        expect(readFileSync(copy, 'utf8')).toBe(layered(readFileSync(resolve(dist, 'css', folder, file), 'utf8')));
      }
    }
    for (const file of ['tokens.css', 'themes.css', 'controls.css', 'effects.css']) expect(existsSync(resolve(dist, 'css', 'layered', file)), file).toBe(true);
    expect(existsSync(resolve(dist, 'css', 'layered', 'fonts.css'))).toBe(false);
  });
});
