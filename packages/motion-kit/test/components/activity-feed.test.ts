import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createActivityFeed } from '../../src/components/activity-feed/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

describe('activity-feed', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount('<div class="mk-activity-feed"></div>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createActivityFeed(root);
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }

  const item = (id: string, time = new Date()) => ({ id, actor: 'Ana Gómez', action: 'comentó en', target: 'Tarea 12', time });
  const box = (top: number) => ({ top, bottom: top + 100, left: 0, right: 100, width: 100, height: 100, x: 0, y: top, toJSON() {} }) as DOMRect;

  test('labels replace every fixed text', async () => {
    media.reduced = true;
    const root = mount('<div class="mk-activity-feed"></div>').firstElementChild as HTMLElement;
    let fail = true;
    const instance = createActivityFeed(root, {
      items: [{ id: 'x', actor: 'Ana', action: 'did', time: 'not a date' }],
      onLoadMore: async () => {
        if (fail) throw new Error('offline');
        return [];
      },
      labels: { loadMore: 'Load more', loading: 'Loading…', retry: 'Try again', end: 'No more activity', noDate: 'Undated', newItems: '{count} new' },
    });
    const more = root.querySelector<HTMLButtonElement>('[data-mk-af-more]')!;
    expect(more.textContent).toBe('Load more');
    expect(root.querySelector('[data-mk-af-heading]')!.textContent).toBe('Undated');
    more.click();
    expect(more.textContent).toBe('Loading…');
    await Promise.resolve();
    await Promise.resolve();
    expect(more.textContent).toBe('Try again');
    fail = false;
    more.click();
    await Promise.resolve();
    await Promise.resolve();
    expect(root.querySelector('[data-mk-af-end]')!.textContent).toBe('No more activity');
    expect(root.querySelector('[role="status"]')!.textContent).toBe('No more activity');
    expect(root.textContent).not.toMatch(/Cargar|Reintentar|Sin fecha/);
    instance.destroy();
  });

  test('without labels the Spanish texts stay', () => {
    const root = mount('<div class="mk-activity-feed"></div>').firstElementChild as HTMLElement;
    const instance = createActivityFeed(root, { onLoadMore: () => [] });
    expect(root.querySelector('[data-mk-af-more]')!.textContent).toBe('Cargar más');
    expect(root.querySelector('[data-mk-af-empty]')!.textContent).toBe('Sin actividad todavía');
    instance.destroy();
  });

  test('an outer scroller decides when new activity waits behind the pill, and the pill scrolls it', () => {
    media.reduced = true;
    const host = mount('<div data-panel style="overflow-y: auto"><div class="mk-activity-feed"></div></div>');
    const panel = host.firstElementChild as HTMLElement;
    const root = panel.firstElementChild as HTMLElement;
    // The panel scrolls (300 px of 1000) and the feed's top is 200 px above the panel's top edge.
    let scrollTop = 300;
    Object.defineProperty(panel, 'scrollHeight', { configurable: true, value: 1000 });
    Object.defineProperty(panel, 'clientHeight', { configurable: true, value: 400 });
    Object.defineProperty(panel, 'scrollTop', { configurable: true, get: () => scrollTop, set: (value: number) => (scrollTop = value) });
    panel.getBoundingClientRect = () => box(0);
    let feedTop = -200;
    root.getBoundingClientRect = () => box(feedTop);
    const instance = createActivityFeed(root, { items: [item('1')], scroller: 'auto', labels: { newItem: '{count} new', newItems: '{count} new' } });
    expect(root.hasAttribute('data-mk-af-external')).toBe(true);
    const pill = root.querySelector<HTMLButtonElement>('[data-mk-af-new]')!;

    instance.prepend([item('2')]);
    expect(pill.hidden).toBe(false);
    expect(pill.textContent).toBe('↑ 1 new');
    expect(instance.items.map((each) => each.id)).toEqual(['1']);

    pill.click();
    // Up by the 200 px the feed's top was out of view.
    expect(scrollTop).toBe(100);
    expect(pill.hidden).toBe(true);
    expect(instance.items.map((each) => each.id)).toEqual(['2', '1']);

    // Feed top in view: new activity comes straight in.
    feedTop = 0;
    instance.prepend([item('3')]);
    expect(pill.hidden).toBe(true);
    expect(instance.items[0]!.id).toBe('3');
    instance.destroy();
    expect(root.hasAttribute('data-mk-af-external')).toBe(false);
  });

  test('scroller: window measures the feed against the viewport', () => {
    media.reduced = true;
    const root = mount('<div class="mk-activity-feed"></div>').firstElementChild as HTMLElement;
    root.getBoundingClientRect = () => box(-500);
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const instance = createActivityFeed(root, { items: [item('1')], scroller: window });
    instance.prepend([item('2'), item('3')]);
    const pill = root.querySelector<HTMLButtonElement>('[data-mk-af-new]')!;
    expect(pill.hidden).toBe(false);
    expect(pill.textContent).toBe('↑ 2 novedades');
    pill.click();
    expect(scrollTo).toHaveBeenCalled();
    expect(instance.items.map((each) => each.id)).toEqual(['2', '3', '1']);
    scrollTo.mockRestore();
    instance.destroy();
  });

  test('by default only the feed scrolling itself holds new activity back', () => {
    const root = mount('<div class="mk-activity-feed"></div>').firstElementChild as HTMLElement;
    root.getBoundingClientRect = () => box(-500);
    const instance = createActivityFeed(root, { items: [item('1')] });
    instance.prepend([item('2')]);
    expect(root.querySelector<HTMLElement>('[data-mk-af-new]')!.hidden).toBe(true);
    expect(instance.items[0]!.id).toBe('2');
    instance.destroy();
  });
});
