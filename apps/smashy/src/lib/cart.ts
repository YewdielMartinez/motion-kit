export interface Line {
  id: string;
  qty: number;
}

type Store = { getItem(key: string): string | null; setItem(key: string, value: string): void };
type Listener = (lines: readonly Line[]) => void;

export function createCart(storage: Store | null, key = 'smashy:cart') {
  const listeners = new Set<Listener>();
  const load = (): Line[] => {
    try {
      const parsed: unknown = JSON.parse(storage?.getItem(key) ?? '[]');
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((l): l is Line => typeof l?.id === 'string' && Number.isInteger(l?.qty) && l.qty > 0);
    } catch {
      return [];
    }
  };
  let lines = load();
  const commit = (next: Line[]) => {
    lines = next;
    try {
      storage?.setItem(key, JSON.stringify(lines));
    } catch {
      /* storage lleno o bloqueado: el carrito sigue en memoria */
    }
    for (const fn of listeners) fn(lines);
  };
  return {
    get lines(): readonly Line[] {
      return lines;
    },
    add(id: string, qty = 1) {
      const n = Math.max(1, Math.floor(qty));
      const hit = lines.some((l) => l.id === id);
      commit(hit ? lines.map((l) => (l.id === id ? { ...l, qty: l.qty + n } : l)) : [...lines, { id, qty: n }]);
    },
    setQty(id: string, qty: number) {
      commit(qty <= 0 ? lines.filter((l) => l.id !== id) : lines.map((l) => (l.id === id ? { ...l, qty } : l)));
    },
    count: () => lines.reduce((n, l) => n + l.qty, 0),
    total: (price: (id: string) => number) => lines.reduce((sum, l) => sum + l.qty * price(l.id), 0),
    subscribe(fn: Listener) {
      listeners.add(fn);
      return () => void listeners.delete(fn);
    },
  };
}

const browserStorage = (): Store | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
};

export const cart = createCart(browserStorage());
