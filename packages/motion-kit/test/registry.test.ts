// @vitest-environment node
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { checkRegistry } from '../scripts/registry-check.mjs';

describe('registry.json', () => {
  test('every entry points at existing files and components follow the template', () => {
    expect(checkRegistry(resolve(__dirname, '..'))).toEqual([]);
  });
});
