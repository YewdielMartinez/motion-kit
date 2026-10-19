import { describe, expect, test, vi } from 'vitest';
import { mount } from './helpers';
import { trackScroll } from '../src';

/** Fake the element's box: jsdom lays nothing out. innerHeight is 768. */
const place = (el: Element, top: number, height = 200) => {
  el.getBoundingClientRect = () => new DOMRect(0, top, 100, height);
};

describe('trackScroll', () => {
  test('top bottom → bottom top: 0 entering, 1 leaving, 0.5 halfway', () => {
    const el = mount('<div></div>').firstElementChild!;
    const values: number[] = [];
    place(el, 900);
    const track = trackScroll(el, { onUpdate: (value) => values.push(value) });
    expect(track.value).toBe(0);
    place(el, -300);
    expect(track.measure()).toBe(1);
    place(el, 284); // (768 − 284) / (768 + 200) = 0.5
    expect(track.measure()).toBeCloseTo(0.5);
    expect(values[0]).toBe(0);
    track.destroy();
  });

  test('custom lines: top center → bottom bottom', () => {
    const el = mount('<div></div>').firstElementChild!;
    place(el, 384, 400); // top at the centre line: start
    const track = trackScroll(el, { start: 'top center', end: 'bottom bottom' });
    expect(track.measure()).toBe(0);
    place(el, 368, 400); // bottom at 768: end
    expect(track.measure()).toBe(1);
    place(el, 376, 400);
    expect(track.measure()).toBeCloseTo(0.5);
    track.destroy();
  });

  test("update() eases toward the target with Siena's .1 a frame; set() jumps", () => {
    const el = mount('<div></div>').firstElementChild!;
    place(el, 900);
    const onUpdate = vi.fn();
    const track = trackScroll(el, { lerp: 0.1, onUpdate });
    place(el, -300);
    track.update(1);
    expect(track.target).toBe(1);
    expect(track.value).toBeCloseTo(0.1);
    track.update(1);
    expect(track.value).toBeCloseTo(0.19);
    track.set(0.4);
    expect(track.value).toBe(0.4);
    expect(onUpdate).toHaveBeenLastCalledWith(0.4);
    track.destroy();
    track.update(1);
    expect(track.value).toBe(0.4);
  });

  test('by default it follows the page exactly, even on a frame with no elapsed time', () => {
    const el = mount('<div></div>').firstElementChild!;
    place(el, 900);
    const track = trackScroll(el);
    place(el, 284);
    track.update(0);
    expect(track.value).toBeCloseTo(0.5);
    track.destroy();
  });
});
