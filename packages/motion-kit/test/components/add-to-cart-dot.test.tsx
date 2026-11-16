import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import { gsap } from '../../src/core/gsap';
import { createAddToCart } from '../../src/components/add-to-cart/engine';
import { defineElements, type MkAddToCartElement } from '../../src/elements';
import { AddToCart } from '../../src/react';

beforeEach(() => {
  media.reduced = false;
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
});

const SHOP = (attrs = '', tag = 'mk-add-to-cart') => `
  <header><a href="/carrito" data-mk-cart-target>Carrito <span data-mk-cart-count>2</span></a></header>
  <article data-mk-cart-item>
    <img data-mk-cart-image src="/taza.jpg" alt="Taza">
    <${tag} class="mk-add-to-cart" ${attrs}><button type="button">Agregar</button></${tag}>
  </article>`;
const finish = () => {
  for (const tween of gsap.globalTimeline.getChildren(true, true, true)) tween.progress(1);
};
const dots = () => document.querySelectorAll<HTMLElement>('[data-mk-cart-dot]');
const boxes = () => document.querySelectorAll<HTMLElement>('[data-mk-cart-box]');
const shop = (options: Parameters<typeof createAddToCart>[1] = {}) => {
  const host = mount(SHOP('', 'div'));
  const root = host.querySelector<HTMLElement>('.mk-add-to-cart')!;
  const instance = createAddToCart(root, options);
  return { host, root, instance, button: root.querySelector('button')!, count: host.querySelector<HTMLElement>('[data-mk-cart-count]')! };
};
const click = (button: HTMLElement, x = 0, y = 0, detail = 1) => button.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x, clientY: y, detail }));

describe("add to cart: variant 'dot'", () => {
  test("the default stays the box; variant 'dot' sends a circle instead, once per click", () => {
    const box = shop();
    click(box.button, 40, 50);
    expect(boxes()).toHaveLength(1);
    expect(dots()).toHaveLength(0);
    box.instance.destroy();
    document.body.innerHTML = '';

    const { instance, button } = shop({ variant: 'dot' });
    expect(instance.variant).toBe('dot');
    click(button, 40, 50);
    click(button, 41, 51);
    click(button, 42, 52);
    expect(boxes()).toHaveLength(0);
    expect(dots()).toHaveLength(3);
    expect(dots()[0].getAttribute('aria-hidden')).toBe('true');
    expect(dots()[0].querySelector('img')).toBeNull();
    // The click point, minus half the dot, is where it is born (jsdom has no layout: 28px fallback).
    expect(dots()[0].style.left).toBe('26px');
    expect(dots()[0].style.top).toBe('36px');
  });

  test('a dot is born at the pointer, or at the centre of the button for the keyboard (click detail 0)', () => {
    const { button } = shop({ variant: 'dot' });
    button.getBoundingClientRect = () => ({ left: 100, top: 200, width: 80, height: 40, right: 180, bottom: 240, x: 100, y: 200, toJSON() {} });
    button.click();
    expect(dots()[0].style.left).toBe('126px');
    expect(dots()[0].style.top).toBe('206px');
  });

  test('the dot lands: it leaves, the count rolls and the cart answers, logic unchanged', () => {
    const lands: number[] = [];
    const { root, instance, button, count } = shop({ variant: 'dot', quantity: 2, onLand: (n) => lands.push(n) });
    click(button, 10, 10);
    click(button, 10, 10);
    expect(instance.count).toBe(6);
    expect(count.textContent).toBe('2');
    finish();
    finish();
    expect(dots()).toHaveLength(0);
    expect(document.querySelectorAll('[data-mk-cart-ripple]')).toHaveLength(0);
    expect(count.textContent).toBe('6');
    expect(lands).toEqual([6, 6]);
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Añadido al carrito: 6');
  });

  test("dot 'image' puts the product picture in the circle; without a picture it stays plain", () => {
    const { button } = shop({ variant: 'dot', dot: 'image' });
    click(button, 5, 5);
    expect(dots()[0].hasAttribute('data-image')).toBe(true);
    expect(dots()[0].querySelector('img')!.getAttribute('src')).toBe('/taza.jpg');
    document.body.innerHTML = '';
    const bare = mount('<b data-mk-cart-target><i data-mk-cart-count>0</i></b><div class="mk-add-to-cart"><button>+</button></div>');
    createAddToCart(bare.querySelector<HTMLElement>('.mk-add-to-cart'), { variant: 'dot', dot: 'image' });
    bare.querySelector('button')!.click();
    expect(dots()[0].hasAttribute('data-image')).toBe(false);
  });

  test('setVariant switches in place: the next click uses the new variant, flights in the air are not cut', () => {
    const { instance, button } = shop();
    click(button, 5, 5);
    expect(boxes()).toHaveLength(1);
    instance.setVariant('dot');
    expect(boxes()).toHaveLength(1);
    click(button, 5, 5);
    expect(dots()).toHaveLength(1);
    instance.setVariant('box');
    click(button, 5, 5);
    expect(boxes()).toHaveLength(2);
    expect(dots()).toHaveLength(1);
  });

  test('reduced motion: no flight at all, the count changes at once', () => {
    media.reduced = true;
    const { button, count } = shop({ variant: 'dot' });
    click(button, 5, 5);
    expect(dots()).toHaveLength(0);
    expect(count.textContent).toBe('3');
  });

  test('destroy in mid-flight removes the dots and the rings, and the DOM is as found', () => {
    const { host, root, instance, button } = shop({ variant: 'dot' });
    click(button, 5, 5);
    click(button, 5, 5);
    expect(dots()).toHaveLength(2);
    expect(document.querySelectorAll('[data-mk-cart-ripple]')).toHaveLength(2);
    instance.destroy();
    expect(dots()).toHaveLength(0);
    expect(document.querySelectorAll('[data-mk-cart-ripple]')).toHaveLength(0);
    expect(root.outerHTML).toBe('<div class="mk-add-to-cart"><button type="button">Agregar</button></div>');
    expect(host.querySelector('[role="status"]')).toBeNull();
  });

  test('the flier carries the --mk-cart-* variables its root sees, and the dot duration is read', () => {
    const { root, button } = shop({ variant: 'dot' });
    root.style.setProperty('--mk-cart-dot-size', '40px');
    root.style.setProperty('--mk-cart-dot-bg', 'rgb(1, 2, 3)');
    root.style.setProperty('--mk-cart-dot-duration', '900ms');
    click(button, 5, 5);
    const dot = dots()[0];
    expect(dot.style.getPropertyValue('--mk-cart-dot-size')).toBe('40px');
    expect(dot.style.getPropertyValue('--mk-cart-dot-bg')).toBe('rgb(1, 2, 3)');
    const total = gsap.globalTimeline.getChildren(false, false, true).find((timeline) => timeline.duration() > 0.8);
    expect(total).toBeTruthy();
  });
});

describe('add to cart: the variant through the attribute and the React prop', () => {
  test('the variant attribute reaches the engine and changes live without recreating it', () => {
    defineElements(['mk-add-to-cart']);
    const host = mount(SHOP('variant="dot"'));
    const element = host.querySelector<MkAddToCartElement>('mk-add-to-cart')!;
    const instance = element.instance!;
    expect(instance.variant).toBe('dot');
    click(element.querySelector('button')!, 5, 5);
    expect(dots()).toHaveLength(1);
    element.setAttribute('variant', 'box');
    expect(element.instance).toBe(instance);
    expect(instance.variant).toBe('box');
    element.setAttribute('dot', 'image');
    element.setAttribute('variant', 'dot');
    click(element.querySelector('button')!, 5, 5);
    expect(dots()).toHaveLength(2);
    expect(dots()[1].hasAttribute('data-image')).toBe(true);
  });

  test('the React prop reaches the engine and a change updates it in place', () => {
    const holder: { current: ReturnType<typeof createAddToCart> | null } = { current: null };
    const { rerender, container } = render(
      <>
        <a data-mk-cart-target><span data-mk-cart-count>0</span></a>
        <AddToCart variant="dot" instanceRef={holder}><button type="button">Agregar</button></AddToCart>
      </>,
    );
    const instance = holder.current!;
    expect(instance.variant).toBe('dot');
    click(container.querySelector('button')!, 5, 5);
    expect(dots()).toHaveLength(1);
    rerender(
      <>
        <a data-mk-cart-target><span data-mk-cart-count>0</span></a>
        <AddToCart variant="box" instanceRef={holder}><button type="button">Agregar</button></AddToCart>
      </>,
    );
    expect(holder.current).toBe(instance);
    expect(instance.variant).toBe('box');
  });
});

describe('add to cart: the stylesheet', () => {
  test('documents its variables with today’s values as fallbacks', () => {
    const css = readFileSync(resolve(__dirname, '../../src/components/add-to-cart/add-to-cart.css'), 'utf8');
    expect(css).toContain('var(--mk-cart-dot-size, 28px)');
    expect(css).toContain('var(--mk-cart-dot-bg, var(--mk-accent))');
    expect(css).toContain('var(--mk-cart-dot-shadow, 0 6px 14px rgb(0 0 0 / 0.28))');
    expect(css).toContain('var(--mk-cart-box, #c99a62)');
    expect(css).toContain('var(--mk-cart-box-shade, #b0824d)');
    expect(css).toContain('var(--mk-cart-tape, var(--mk-accent))');
    // The box no longer declares its colours on itself: an ancestor's value can reach it.
    expect(css).not.toMatch(/--mk-cart-box:\s*#c99a62;/);
  });
});
