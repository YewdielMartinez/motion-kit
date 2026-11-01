import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { gsap } from '../../src/core/gsap';
import { createAddToCart } from '../../src/components/add-to-cart/engine';

beforeEach(() => {
  media.reduced = true;
});
afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

const shop = () => {
  const host = mount(`
    <header><a href="/carrito" data-mk-cart-target>Carrito <span data-mk-cart-count>2</span></a></header>
    <article data-mk-cart-item>
      <img data-mk-cart-image src="/taza.jpg" alt="Taza">
      <div class="mk-add-to-cart"><button type="button">Agregar</button></div>
    </article>`);
  return {
    host,
    root: host.querySelector<HTMLElement>('.mk-add-to-cart')!,
    button: host.querySelector<HTMLButtonElement>('button')!,
    count: host.querySelector<HTMLElement>('[data-mk-cart-count]')!,
    cart: host.querySelector<HTMLElement>('[data-mk-cart-target]')!,
  };
};
const finish = () => {
  for (const tween of gsap.globalTimeline.getChildren(true, true, true)) tween.progress(1);
};

describe('add to cart', () => {
  test('reduced motion: a click counts at once from the cart number and says so', () => {
    const { root, button, count } = shop();
    const onAdd = vi.fn();
    const onLand = vi.fn();
    const added = createAddToCart(root, { onAdd, onLand });
    expect(added.count).toBe(2);
    button.click();
    expect(onAdd).toHaveBeenCalledWith(3);
    expect(count.textContent).toBe('3');
    expect(onLand).toHaveBeenCalledWith(3);
    expect(document.querySelector('[data-mk-cart-box]')).toBeNull();
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Añadido al carrito: 3');
  });

  test('with motion: the picture is packed into a box that flies to the cart; the count rolls when it lands', () => {
    media.reduced = false;
    const { root, button, count, cart } = shop();
    const events: number[] = [];
    cart.closest('body')!.addEventListener('mk:land', (event) => events.push((event as CustomEvent).detail.count));
    const added = createAddToCart(root, { quantity: 2 });
    button.click();
    const box = document.querySelector<HTMLElement>('[data-mk-cart-box]')!;
    expect(box.getAttribute('aria-hidden')).toBe('true');
    expect(box.querySelector('img')!.getAttribute('src')).toBe('/taza.jpg');
    expect(box.querySelectorAll('[data-mk-cart-flap]')).toHaveLength(2);
    expect(added.count).toBe(4);
    // The cart still shows the old number while the box is in the air.
    expect(count.textContent).toBe('2');
    finish();
    // The landing starts the count's roll: let it finish too.
    finish();
    expect(document.querySelector('[data-mk-cart-box]')).toBeNull();
    expect(count.textContent).toBe('4');
    expect(events).toEqual([4]);
  });

  test('a target and an image given as selectors; setCount; destroy drops the boxes in the air', () => {
    media.reduced = false;
    const host = mount('<div id="bolsa"><b data-mk-cart-count>0</b></div><img id="foto" src="/x.png" alt=""><div class="mk-add-to-cart"><button>+</button></div>');
    const root = host.querySelector<HTMLElement>('.mk-add-to-cart')!;
    const added = createAddToCart(root, { target: '#bolsa', image: '#foto' });
    added.setCount(5);
    expect(host.querySelector('[data-mk-cart-count]')!.textContent).toBe('5');
    root.querySelector('button')!.click();
    expect(document.querySelector('[data-mk-cart-box] img')!.getAttribute('src')).toBe('/x.png');
    added.destroy();
    expect(document.querySelector('[data-mk-cart-box]')).toBeNull();
    expect(root.outerHTML).toBe('<div class="mk-add-to-cart"><button>+</button></div>');
  });
});
