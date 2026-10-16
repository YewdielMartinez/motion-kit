import { afterEach, describe, expect, test, vi } from 'vitest';
import { clean, mount } from './helpers';
import { media } from './setup';
import { autoInit, parseOptions } from '../src/auto';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('parseOptions', () => {
  test('converts data-mk-* attributes and skips state attributes', () => {
    const el = mount('<div data-mk="curved-carousel" data-mk-friction=".9" data-mk-throw-boost="3" data-mk-trigger="load" data-mk-ready data-mk-entrance="false"></div>')
      .firstElementChild as HTMLElement;
    expect(parseOptions(el)).toEqual({ friction: 0.9, throwBoost: 3, trigger: 'load', entrance: false });
  });
});

describe('autoInit', () => {
  const markup = [
    '<h2 data-mk="words">Hello there</h2>',
    '<h1><span data-mk="fit-text words" data-mk-by="chars">Portfolio</span></h1>',
    '<div data-mk="radial-menu"><button data-mk-toggle>o</button><button data-mk-item>1</button></div>',
    '<div data-mk="curved-carousel"><a data-mk-slide>A</a><a data-mk-slide>B</a></div>',
  ].join('');

  test('starts every recipe (several per element), is idempotent and cleans up', async () => {
    const host = mount(markup);
    const before = clean(host.innerHTML);
    const destroy = autoInit(host);
    await flush();
    for (const el of host.querySelectorAll('[data-mk]')) expect(el.hasAttribute('data-mk-ready')).toBe(true);

    const again = autoInit(host);
    await flush();
    again(); // created nothing, so it must not tear anything down
    expect(host.querySelector('[data-mk="radial-menu"]')!.hasAttribute('data-mk-ready')).toBe(true);

    destroy();
    expect(clean(host.innerHTML)).toBe(before);
  });

  test('carousel slides dispatch mk:select', () => {
    const host = mount(markup);
    const destroy = autoInit(host, { only: ['curved-carousel'] });
    const listener = vi.fn();
    host.addEventListener('mk:select', listener);
    host.querySelectorAll<HTMLElement>('[data-mk-slide]')[1]!.click();
    expect(listener).toHaveBeenCalledTimes(1);
    expect((listener.mock.calls[0]![0] as CustomEvent).detail.index).toBe(1);
    destroy();
  });

  test('unknown recipes warn instead of throwing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const host = mount('<div data-mk="nope"></div>');
    expect(() => autoInit(host)()).not.toThrow();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
