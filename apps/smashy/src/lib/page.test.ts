// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { onPage, onPersist } from './page';

describe('onPage', () => {
  it('monta en cada page-load y destruye antes del siguiente swap', () => {
    document.body.innerHTML = '<div class="x"></div><div class="x"></div>';
    const destroy = vi.fn();
    const factory = vi.fn(() => ({ destroy }));
    onPage('.x', factory);
    document.dispatchEvent(new Event('astro:page-load'));
    expect(factory).toHaveBeenCalledTimes(2);
    document.dispatchEvent(new Event('astro:before-swap'));
    expect(destroy).toHaveBeenCalledTimes(2);
    document.dispatchEvent(new Event('astro:page-load'));
    expect(factory).toHaveBeenCalledTimes(4);
  });

  it('ignora factories que no devuelven instancia', () => {
    document.body.innerHTML = '<p class="y"></p>';
    onPage('.y', () => undefined);
    expect(() => {
      document.dispatchEvent(new Event('astro:page-load'));
      document.dispatchEvent(new Event('astro:before-swap'));
    }).not.toThrow();
  });
});

describe('onPersist', () => {
  it('monta solo en el primer page-load', () => {
    document.body.innerHTML = '<header class="h"></header>';
    const factory = vi.fn();
    onPersist('.h', factory);
    document.dispatchEvent(new Event('astro:page-load'));
    document.dispatchEvent(new Event('astro:page-load'));
    expect(factory).toHaveBeenCalledTimes(1);
  });
});
