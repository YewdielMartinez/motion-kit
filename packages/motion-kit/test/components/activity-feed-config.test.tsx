import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { media } from '../setup';
import * as engine from '../../src/components/activity-feed/engine';
import { createActivityFeed } from '../../src/components/activity-feed/engine';
import { ActivityFeed } from '../../src/components/activity-feed/react';
import { defineActivityFeed, type MkActivityFeedElement } from '../../src/components/activity-feed/element';

vi.mock('../../src/components/activity-feed/engine', async (original) => {
  const actual = await original<typeof import('../../src/components/activity-feed/engine')>();
  return { ...actual, createActivityFeed: vi.fn(actual.createActivityFeed) };
});
const factory = vi.mocked(engine.createActivityFeed);

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
  factory.mockClear();
});
media.reduced = true;

const items = [{ id: 'a', actor: 'Ana Gómez', action: 'comentó en', target: 'Tarea 12', time: new Date(), kind: 'comment' as const }];
const host = () => document.body.appendChild(document.createElement('div'));

describe('activity-feed: density, avatars, badges and dividers', () => {
  test('the options reach the root as data attributes, change live and are released by destroy()', () => {
    const root = host();
    const before = root.outerHTML;
    const feed = createActivityFeed(root, { items, density: 'compact', avatars: false, badges: false, dividers: true });
    expect(root.dataset.density).toBe('compact');
    expect(root.dataset.avatars).toBe('false');
    expect(root.dataset.badges).toBe('false');
    expect(root.hasAttribute('data-dividers')).toBe(true);
    const entry = root.querySelector('[data-mk-af-item]');
    feed.setDensity('spacious');
    feed.setAvatars(true);
    feed.setBadges(true);
    feed.setDividers(false);
    expect(root.dataset.density).toBe('spacious');
    for (const name of ['data-avatars', 'data-badges', 'data-dividers']) expect(root.hasAttribute(name)).toBe(false);
    expect(root.querySelector('[data-mk-af-item]')).toBe(entry);
    feed.setDensity('regular');
    expect(root.hasAttribute('data-density')).toBe(false);
    feed.setDensity('compact');
    feed.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test('by default the root carries none of them (today\'s look)', () => {
    const root = host();
    createActivityFeed(root, { items });
    for (const name of ['data-density', 'data-avatars', 'data-badges', 'data-dividers']) expect(root.hasAttribute(name)).toBe(false);
  });

  test('React: the props change in place without recreating the feed', () => {
    const view = render(<ActivityFeed items={items} density="compact" dividers />);
    const root = view.container.firstElementChild as HTMLElement;
    expect(factory).toHaveBeenCalledTimes(1);
    expect(root.dataset.density).toBe('compact');
    expect(root.hasAttribute('data-dividers')).toBe(true);
    const entry = root.querySelector('[data-mk-af-item]');
    view.rerender(<ActivityFeed items={items} density="spacious" avatars={false} badges={false} />);
    expect(factory).toHaveBeenCalledTimes(1);
    expect(root.dataset.density).toBe('spacious');
    expect(root.dataset.avatars).toBe('false');
    expect(root.dataset.badges).toBe('false');
    expect(root.hasAttribute('data-dividers')).toBe(false);
    expect(root.querySelector('[data-mk-af-item]')).toBe(entry);
  });

  test('element: the attributes update the live instance', () => {
    defineActivityFeed();
    const el = document.createElement('mk-activity-feed') as MkActivityFeedElement;
    el.setAttribute('items', JSON.stringify([{ ...items[0], time: new Date().toISOString() }]));
    document.body.append(el);
    const instance = el.instance;
    el.setAttribute('density', 'compact');
    el.setAttribute('avatars', 'false');
    el.setAttribute('badges', 'false');
    el.setAttribute('dividers', '');
    expect(el.instance).toBe(instance);
    expect(el.dataset.density).toBe('compact');
    expect(el.dataset.avatars).toBe('false');
    expect(el.dataset.badges).toBe('false');
    expect(el.hasAttribute('data-dividers')).toBe(true);
    el.removeAttribute('avatars');
    el.removeAttribute('dividers');
    expect(el.hasAttribute('data-avatars')).toBe(false);
    expect(el.hasAttribute('data-dividers')).toBe(false);
  });
});

describe('activity-feed: the stylesheet', () => {
  const css = readFileSync(resolve(__dirname, '../../src/components/activity-feed/activity-feed.css'), 'utf8');

  test('the documented variables keep today\'s values as fallbacks', () => {
    const expected: Array<[string, string]> = [
      ['--mk-af-color', 'var(--mk-text)'],
      ['--mk-af-accent', 'var(--mk-accent)'],
      ['--mk-af-on-accent', 'var(--mk-on-accent)'],
      ['--mk-af-day-gap', '1rem'],
      ['--mk-af-heading-color', 'var(--mk-muted)'],
      ['--mk-af-heading-size', '0.75rem'],
      ['--mk-af-item-gap', '0.15rem'],
      ['--mk-af-item-padding', '0.6rem 0.5rem'],
      ['--mk-af-item-radius', '12px'],
      ['--mk-af-gutter', '0.75rem'],
      ['--mk-af-avatar-size', '2.25rem'],
      ['--mk-af-badge-size', '1.05rem'],
      ['--mk-af-complete', '#1f9d5b'],
      ['--mk-af-line-size', '0.9375rem'],
      ['--mk-af-detail-bg', 'var(--mk-surface-3)'],
      ['--mk-af-detail-radius', '10px'],
      ['--mk-af-time-color', 'var(--mk-muted)'],
      ['--mk-af-time-size', '0.75rem'],
      ['--mk-af-button-bg', 'var(--mk-surface-3)'],
      ['--mk-af-divider', 'var(--mk-outline-soft)'],
    ];
    for (const [name, fallback] of expected) expect(css, name).toContain(`var(${name}, ${fallback})`);
    expect(css).toContain('var(--mk-af-fresh-bg, color-mix(');
  });

  test('density, avatars, badges and dividers have rules', () => {
    for (const rule of ["[data-density='compact']", "[data-density='spacious']", "[data-avatars='false']", "[data-badges='false']", '[data-dividers]']) expect(css).toContain(rule);
  });
});
