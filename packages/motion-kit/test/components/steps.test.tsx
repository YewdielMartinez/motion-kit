import { afterEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { cleanLoose, mount } from '../helpers';
import { media } from '../setup';
import { chatBackgroundOf, createChatBackground, createSteps, gsap } from '../../src';
import { defineElements, type MkStepsElement } from '../../src/elements';
import { ChatBackground, Steps } from '../../src/react';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
});

const markup = `<div class="mk-steps">
  <div class="mk-chat-background"></div>
  <p>Paso <span data-mk-counter>1</span></p>
  <section data-mk-step><h2 data-mk-flow-item>Hola</h2><button data-mk-flow-item data-mk-step-next>Seguir</button></section>
  <section data-mk-step><h2 data-mk-step-title data-mk-flow-item>Tu nombre</h2><button data-mk-step-prev>Atrás</button></section>
  <section data-mk-step><h2>Listo</h2><section data-mk-step>anidado</section></section>
</div>`;

const finishTweens = () => {
  for (const tween of gsap.globalTimeline.getChildren(false, true, false)) tween.progress(1);
};

describe('steps engine', () => {
  test('shows one step, moves with next / prev / goTo, rolls the counter and focuses the title', async () => {
    media.reduced = true;
    const host = mount(markup);
    const root = host.firstElementChild as HTMLElement;
    const before = host.innerHTML;
    const onChange = vi.fn();
    const steps = createSteps(root, { onChange });
    expect(steps.count).toBe(3);
    expect(steps.steps.map((step) => step.hidden)).toEqual([false, true, true]);
    const events: number[] = [];
    root.addEventListener('mk:step', (event) => events.push((event as CustomEvent).detail.index));
    await steps.next();
    expect(steps.index).toBe(1);
    expect(steps.steps.map((step) => step.hidden)).toEqual([true, false, true]);
    expect(root.querySelector('[data-mk-counter]')!.textContent).toBe('2');
    expect(document.activeElement).toBe(steps.steps[1]!.querySelector('h2'));
    expect(onChange).toHaveBeenCalledWith(1, 0);
    await steps.goTo(9);
    expect(steps.index).toBe(2);
    expect(steps.steps[2]!.querySelector('h2')!.getAttribute('tabindex')).toBe('-1');
    await steps.prev();
    expect(events).toEqual([1, 2, 1]);
    steps.destroy();
    expect(cleanLoose(host.innerHTML)).toBe(cleanLoose(before));
  });

  test('buttons inside drive it; quick changes settle on the last one', async () => {
    media.reduced = true;
    const host = mount(markup);
    const root = host.firstElementChild as HTMLElement;
    const steps = createSteps(root);
    root.querySelector<HTMLElement>('[data-mk-step-next]')!.click();
    void steps.goTo(2);
    await steps.goTo(0);
    expect(steps.index).toBe(0);
    steps.destroy();
  });

  test('with motion the old items flow out before the next step flows in', async () => {
    const host = mount(markup);
    const root = host.firstElementChild as HTMLElement;
    const steps = createSteps(root);
    const first = [...steps.steps[0]!.querySelectorAll<HTMLElement>('[data-mk-flow-item]')];
    expect(gsap.getTweensOf(first).length).toBeGreaterThan(0);
    finishTweens();
    const moving = steps.next();
    expect(steps.steps[1]!.hidden).toBe(true);
    finishTweens();
    await moving;
    expect(steps.steps[1]!.hidden).toBe(false);
    const second = [...steps.steps[1]!.querySelectorAll<HTMLElement>('[data-mk-flow-item]')];
    expect(gsap.getTweensOf(second).length).toBeGreaterThan(0);
    steps.destroy();
    expect(first.map((item) => item.getAttribute('style') ?? '')).toEqual(['', '']);
  });

  test('busy drives the chat background inside', () => {
    media.reduced = true;
    const host = mount(markup);
    const root = host.firstElementChild as HTMLElement;
    const background = createChatBackground(root.querySelector('.mk-chat-background'));
    const steps = createSteps(root);
    steps.busy(true);
    expect(root.getAttribute('aria-busy')).toBe('true');
    expect(background.energy).toBeCloseTo(1.6);
    steps.busy(false);
    expect(root.hasAttribute('aria-busy')).toBe(false);
    expect(chatBackgroundOf(root.querySelector('.mk-chat-background'))!.energy).toBe(0);
    steps.destroy();
    background.destroy();
  });
});

describe('<mk-steps>', () => {
  test('the index attribute moves to that step', async () => {
    media.reduced = true;
    defineElements(['mk-steps']);
    const host = mount(`<mk-steps index="1"><section data-mk-step>uno</section><section data-mk-step>dos</section></mk-steps>`);
    const element = host.firstElementChild as MkStepsElement;
    expect(element.instance!.index).toBe(1);
    const instance = element.instance;
    element.setAttribute('index', '0');
    await element.instance!.goTo(0);
    expect(element.instance).toBe(instance);
    expect(element.querySelectorAll('[data-mk-step]')[0]!.hasAttribute('hidden')).toBe(false);
  });
});

describe('React <Steps>', () => {
  test('controlled index, counter and busy background', async () => {
    media.reduced = true;
    const onChange = vi.fn();
    const view = (index: number, busy = false) => (
      <Steps index={index} busy={busy} onChange={onChange}>
        <ChatBackground />
        <Steps.Counter />
        <Steps.Step>
          <h2>Uno</h2>
          <button data-mk-step-next>Seguir</button>
        </Steps.Step>
        <Steps.Step>
          <h2>Dos</h2>
        </Steps.Step>
      </Steps>
    );
    const { container, rerender } = render(view(0));
    const sections = [...container.querySelectorAll<HTMLElement>('[data-mk-step]')];
    expect(sections.map((section) => section.hidden)).toEqual([false, true]);
    expect(container.querySelector('[data-mk-counter]')!.textContent).toBe('1');
    act(() => rerender(view(1, true)));
    // jsdom runs no animation frame inside an async act(): wait for one outside it.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(sections.map((section) => section.hidden)).toEqual([true, false]);
    expect(container.querySelector('[data-mk-counter]')!.textContent).toBe('2');
    expect(onChange).toHaveBeenCalledWith(1, 0);
    const background = container.querySelector('.mk-chat-background')!;
    expect(chatBackgroundOf(background)!.energy).toBeCloseTo(1.6);
  });
});

describe('Steps align', () => {
  afterEach(() => cleanup());

  test('centred by default; align="start" marks the root for the top-left layout', () => {
    const view = (align?: 'center' | 'start') => (
      <Steps align={align}>
        <Steps.Step>
          <h2>Uno</h2>
        </Steps.Step>
      </Steps>
    );
    const { container, rerender } = render(view());
    const root = container.querySelector('.mk-steps')!;
    expect(root.hasAttribute('data-mk-align')).toBe(false);
    rerender(view('start'));
    expect(root.getAttribute('data-mk-align')).toBe('start');
  });
});
