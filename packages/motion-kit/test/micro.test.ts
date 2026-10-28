import { afterEach, describe, expect, test } from 'vitest';
import { mount } from './helpers';
import { media } from './setup';
import { blurIn, burst, press, ringPulse, rollDigits, shake } from '../src/motion/micro';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

describe('micro', () => {
  test('reduced motion returns null and leaves the final state', () => {
    media.reduced = true;
    const el = mount('<span>1</span>').firstElementChild as HTMLElement;
    expect(press(el)).toBeNull();
    expect(blurIn(el)).toBeNull();
    expect(shake(el)).toBeNull();
    expect(ringPulse(el)).toBeNull();
    expect(burst(el)).toBeNull();
    expect(rollDigits(el, '12', 1)).toBeNull();
    expect(el.textContent).toBe('12');
    expect(el.hasAttribute('style')).toBe(false);
  });

  test('burst adds a decorative layer and removes it when finished or killed', () => {
    const el = mount('<button>Like</button>').firstElementChild as HTMLElement;
    const first = burst(el, { count: 5 })!;
    expect(el.querySelector('[data-mk-burst]')!.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelectorAll('[data-mk-burst] > span').length).toBe(11);
    first.progress(1);
    expect(el.querySelector('[data-mk-burst]')).toBeNull();
    const second = burst(el)!;
    second.kill();
    second.eventCallback('onInterrupt')?.();
    expect(el.querySelector('[data-mk-burst]')).toBeNull();
    expect(el.hasAttribute('style')).toBe(false);
  });

  test('rollDigits keeps an accessible text while rolling and ends as plain text', () => {
    const el = mount('<span>9</span>').firstElementChild as HTMLElement;
    const roll = rollDigits(el, '10', 1)!;
    expect(el.querySelector('.mk-sr-only')!.textContent).toBe('10');
    expect(el.querySelector('[aria-hidden="true"]')).not.toBeNull();
    roll.progress(1);
    expect(el.innerHTML).toBe('10');
    rollDigits(el, '8', -1);
    rollDigits(el, '7', -1)!.progress(1);
    expect(el.innerHTML).toBe('7');
  });

  test('ringPulse restores the authored outline', () => {
    const el = mount('<div style="outline-color: red"></div>').firstElementChild as HTMLElement;
    ringPulse(el)!.progress(1);
    expect(el.style.outlineColor).toBe('red');
    expect(el.style.outlineStyle).toBe('');
  });
});
