import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CATEGORIES, PRODUCTS, STARS, byId, formatMXN } from './menu';
import { CAPAS } from './capas';

const publicFile = (src: string) => fileURLToPath(new URL(`../../public${src}`, import.meta.url));

describe('menu', () => {
  it('formatea pesos mexicanos', () => {
    expect(formatMXN(129)).toBe('$129');
    expect(formatMXN(1290)).toBe('$1,290');
  });

  it('tiene 6 burgers, 3 extras y 3 bebidas con ids únicos', () => {
    expect(PRODUCTS.filter((p) => p.category === 'burgers')).toHaveLength(6);
    expect(PRODUCTS.filter((p) => p.category === 'extras')).toHaveLength(3);
    expect(PRODUCTS.filter((p) => p.category === 'bebidas')).toHaveLength(3);
    expect(new Set(PRODUCTS.map((p) => p.id)).size).toBe(PRODUCTS.length);
    expect(CATEGORIES.map((c) => c.id)).toEqual(['burgers', 'extras', 'bebidas']);
  });

  it('cada estrella apunta a una burger', () => {
    expect(STARS).toHaveLength(4);
    for (const s of STARS) expect(byId(s.id)?.category).toBe('burgers');
  });

  it('cada imagen existe en public/', () => {
    for (const p of PRODUCTS) expect(existsSync(publicFile(p.image)), p.image).toBe(true);
    for (const c of CAPAS) expect(existsSync(publicFile(c.image)), c.image).toBe(true);
  });
});
