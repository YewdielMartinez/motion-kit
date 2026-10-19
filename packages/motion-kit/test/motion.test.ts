import { afterEach, describe, expect, test, vi } from 'vitest';
import { media } from './setup';
import { mount } from './helpers';
import {
  captureLayout,
  countTo,
  enterMessages,
  fitComposer,
  flowIn,
  flowInMenu,
  flowOut,
  gsap,
  reflowLayout,
  revealCounter,
  revealFrom,
  slideIndicator,
  stepChange,
  toggleDetails,
} from '../src';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

const items = (count = 3) => {
  const host = mount(Array.from({ length: count }, (_, i) => `<p>item ${i}</p>`).join(''));
  return [...host.querySelectorAll('p')] as HTMLElement[];
};

describe('flow', () => {
  test('flowOut lasts .5 s; reduced hides at once and returns null', () => {
    const tween = flowOut(items());
    expect(tween?.vars.duration).toBe(0.5);
    tween?.kill();
    media.reduced = true;
    const list = items();
    expect(flowOut(list)).toBeNull();
    expect(list[0].style.opacity).toBe('0');
  });

  test('flowIn style 2 starts from scale .9; reverse flips the order', () => {
    const list = items();
    const tween = flowIn(list, { style: 2, reverse: true })!;
    expect(gsap.getProperty(list[0], 'scale')).toBe(0.9);
    expect(tween.targets()[0]).toBe(list[2]);
    tween.kill();
  });

  test('flowIn with a target selector animates the matches inside the container', () => {
    const host = mount('<div><span data-flow-item>a</span><span>b</span><span data-flow-item>c</span></div>');
    const tween = flowIn(host.firstElementChild!, { target: '[data-flow-item]' })!;
    expect(tween.targets()).toHaveLength(2);
    tween.kill();
  });

  test('flowInMenu waits .1 s and staggers .04 s', () => {
    const tween = flowInMenu(items())!;
    expect(tween.delay()).toBe(0.1);
    expect(tween.vars.duration).toBe(0.35);
    expect(tween.vars.stagger).toBe(0.04);
    tween.kill();
  });

  test('stepChange runs the mutation once and resolves (reduced)', async () => {
    media.reduced = true;
    const host = mount('<div><p>step 1</p></div>');
    const container = host.firstElementChild as HTMLElement;
    const mutate = vi.fn(() => {
      container.innerHTML = '<p>step 2</p>';
    });
    await stepChange(container, mutate);
    expect(mutate).toHaveBeenCalledTimes(1);
    expect(container.textContent).toBe('step 2');
  });
});

describe('details', () => {
  test('reduced toggles at once', () => {
    media.reduced = true;
    const host = mount('<details><summary>s</summary><p>c</p></details>');
    const details = host.querySelector('details')!;
    toggleDetails(details, true);
    expect(details.open).toBe(true);
    toggleDetails(details, false);
    expect(details.open).toBe(false);
  });
});

describe('numbers', () => {
  test('countTo writes the formatted end value (reduced)', () => {
    media.reduced = true;
    const host = mount('<span>0</span>');
    const el = host.querySelector('span')!;
    expect(countTo(el, 1200, { from: 0 })).toBeNull();
    expect(el.textContent).toBe('1200');
    countTo(el, 5, { format: (n) => `$${Math.round(n)}` });
    expect(el.textContent).toBe('$5');
  });

  test('revealCounter writes the end value (reduced)', () => {
    media.reduced = true;
    const host = mount('<span>0</span>');
    const el = host.querySelector('span')!;
    revealCounter(el, 50);
    expect(el.textContent).toBe('50');
  });
});

describe('indicator', () => {
  test('immediate placement copies the target box', () => {
    const host = mount('<div><button>a</button><span></span></div>');
    const button = host.querySelector('button')!;
    const indicator = host.querySelector('span')!;
    Object.defineProperties(button, {
      offsetLeft: { value: 12 },
      offsetTop: { value: 4 },
      offsetWidth: { value: 80 },
      offsetHeight: { value: 32 },
    });
    slideIndicator(indicator, button, { immediate: true });
    expect(indicator.style.width).toBe('80px');
    expect(indicator.style.height).toBe('32px');
    expect(gsap.getProperty(indicator, 'x')).toBe(12);
  });
});

describe('reveal', () => {
  test('reduced does nothing; otherwise cancel removes the veil', () => {
    const host = mount('<section><p>x</p></section>');
    const section = host.querySelector('section')!;
    media.reduced = true;
    expect(revealFrom(section)).toBeNull();
    media.reduced = false;
    const handle = revealFrom(section)!;
    expect(section.children).toHaveLength(2);
    handle.cancel();
    expect(section.children).toHaveLength(1);
    expect(section.style.position).toBe('');
  });
});

describe('chat', () => {
  test('reduced messages are not split', () => {
    media.reduced = true;
    const host = mount('<div data-mk-role="user"><p data-mk-text>hola mundo</p></div>');
    expect(enterMessages([host.firstElementChild as HTMLElement])).toBeNull();
    expect(host.querySelector('.mk-split-word')).toBeNull();
  });

  test('words split for the animation and come back when it is killed', () => {
    const host = mount('<div data-mk-role="assistant"><p data-mk-text>hola mundo</p></div>');
    const before = host.innerHTML;
    const timeline = enterMessages([host.firstElementChild as HTMLElement])!;
    expect(host.querySelectorAll('.mk-split-word')).toHaveLength(2);
    expect(gsap.getProperty(host.firstElementChild!, 'transformOrigin')).toContain('0%');
    timeline.progress(1);
    expect(host.querySelector('.mk-split-word')).toBeNull();
    expect(host.innerHTML.replace(/ style="[^"]*"/g, '')).toBe(before);
  });

  test('fitComposer keeps at least the minimum height (reduced)', () => {
    media.reduced = true;
    const host = mount('<textarea></textarea>');
    const field = host.querySelector('textarea')!;
    fitComposer(field);
    expect(field.style.height).toBe('64px');
  });
});

describe('layout', () => {
  test('reduced reflow returns null without throwing', () => {
    media.reduced = true;
    const host = mount('<ul><li data-flip-id="a">a</li><li data-flip-id="b">b</li></ul>');
    const list = host.querySelector('ul')!;
    const captured = captureLayout(list, 'li');
    list.prepend(list.lastElementChild!);
    expect(reflowLayout(list, 'li', captured)).toBeNull();
  });
});
