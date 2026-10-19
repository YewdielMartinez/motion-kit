import { describe, expect, test, vi } from 'vitest';
import { MkElement, defineElement, type OptionType } from '../src/elements';
import type { Instance } from '../src';
import { mount } from './helpers';

const create = vi.fn((_options: Record<string, unknown>): Instance => ({ destroy: destroySpy }));
const destroySpy = vi.fn();

class TestElement extends MkElement {
  static options: Record<string, OptionType> = { speed: 'string', count: 'number', loop: 'boolean', ids: 'list', config: 'json' };
  protected create(options: Record<string, unknown>) {
    return create(options);
  }
}

describe('MkElement', () => {
  test('maps attributes to options, recreates on change and destroys on removal', () => {
    defineElement('mk-test-element', TestElement);
    defineElement('mk-test-element', TestElement); // idempotent
    const host = mount('<mk-test-element speed="slow" count="3" loop ids="a, b" config=\'{"x":1}\'></mk-test-element>');
    expect(create).toHaveBeenLastCalledWith({ speed: 'slow', count: 3, loop: true, ids: ['a', 'b'], config: { x: 1 } });
    const element = host.firstElementChild!;
    element.setAttribute('count', '4');
    expect(create).toHaveBeenCalledTimes(2);
    expect(destroySpy).toHaveBeenCalledTimes(1);
    expect(create.mock.lastCall![0].count).toBe(4);
    element.setAttribute('loop', 'false');
    expect(create.mock.lastCall![0].loop).toBe(false);
    element.remove();
    expect(destroySpy).toHaveBeenCalledTimes(3);
  });
});
