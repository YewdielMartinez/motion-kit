import { describe, expect, it, vi } from 'vitest';
import { createCart } from './cart';

const memory = () => {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), data };
};

describe('createCart', () => {
  it('suma cantidades y total', () => {
    const cart = createCart(memory());
    cart.add('a');
    cart.add('a');
    cart.add('b');
    expect(cart.lines).toEqual([{ id: 'a', qty: 2 }, { id: 'b', qty: 1 }]);
    expect(cart.count()).toBe(3);
    expect(cart.total((id) => (id === 'a' ? 100 : 50))).toBe(250);
  });

  it('añade varias unidades de una vez', () => {
    const cart = createCart(memory());
    cart.add('a', 3);
    cart.add('a', 2);
    expect(cart.lines).toEqual([{ id: 'a', qty: 5 }]);
  });

  it('quita la línea al poner cantidad 0', () => {
    const cart = createCart(memory());
    cart.add('a');
    cart.setQty('a', 0);
    expect(cart.lines).toEqual([]);
  });

  it('persiste y recupera', () => {
    const store = memory();
    createCart(store).add('a');
    expect(createCart(store).lines).toEqual([{ id: 'a', qty: 1 }]);
  });

  it('ignora datos corruptos o un storage que falla', () => {
    const bad = { getItem: () => '{nope', setItem: () => { throw new Error('quota'); } };
    const cart = createCart(bad);
    expect(cart.lines).toEqual([]);
    expect(() => cart.add('a')).not.toThrow();
    expect(createCart(null).lines).toEqual([]);
  });

  it('avisa a los suscriptores', () => {
    const cart = createCart(memory());
    const fn = vi.fn();
    const off = cart.subscribe(fn);
    cart.add('a');
    off();
    cart.add('a');
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
