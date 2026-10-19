// @vitest-environment node
import { expect, test } from 'vitest';
import * as main from '../../src';
import * as gpu from '../../src/gl';
import { recipeNames } from '../../src/auto';

test('SSR imports are safe and GPU factories remain exclusive to the optional entry', () => {
  expect(typeof window).toBe('undefined');
  for (const name of ['createLiquidBlend', 'createMatcap', 'createShaderGrain', 'createShaderBlur'] as const) {
    expect(gpu[name]).toBeTypeOf('function');
    expect(main).not.toHaveProperty(name);
    expect(gpu[name](null).mode).toBe('none');
  }
  expect(recipeNames).not.toContain('shader-grain');
  expect(recipeNames).toContain('infinite-reel');
});
