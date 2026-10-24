import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';

export interface PaginationOptions {
  totalPages?: number;
  page?: number;
  siblings?: number;
  pageLabel?: (page: number) => string;
  onChange?: (page: number) => void;
}
export interface PaginationInstance extends Instance {
  setPage(page: number, notify?: boolean): void;
  setTotalPages(total: number): void;
  readonly page: number;
  readonly totalPages: number;
}
// Reserve room for the page-window arithmetic so incrementing always progresses.
const positive = (n: number | undefined, fallback: number) => Number.isFinite(n) ? Math.max(1, Math.min(Number.MAX_SAFE_INTEGER - 32, Math.floor(n!))) : fallback;

/** Renders a bounded window of pages, even when totalPages is very large. */
export function createPagination(root: HTMLElement | null, options: PaginationOptions = {}): PaginationInstance {
  const pages = root?.querySelector<HTMLElement>('[data-mk-pagination-pages]');
  if (!root || !pages) return inert({ setPage() {}, setTotalPages() {}, page: 1, totalPages: 1 });
  const scope = createScope();
  const original = [...pages.childNodes];
  const previous = root.querySelector<HTMLButtonElement>('[data-mk-pagination-previous]');
  const next = root.querySelector<HTMLButtonElement>('[data-mk-pagination-next]');
  let total = positive(options.totalPages, 10);
  let page = Math.min(total, positive(options.page, 1));
  const siblings = Math.min(10, Math.max(0, Number.isFinite(options.siblings) ? Math.floor(options.siblings!) : 1));
  scope.attr(root, 'data-mk-ready', '');
  const render = () => {
    const hadFocus = pages.contains(document.activeElement);
    const selected = new Set([1, total]);
    for (let n = Math.max(1, page - siblings); n <= Math.min(total, page + siblings); n++) selected.add(n);
    const fragment = document.createDocumentFragment();
    let last = 0;
    for (const n of [...selected].sort((a, b) => a - b)) {
      if (last && n - last > 1) {
        const gap = document.createElement('span');
        gap.className = 'mk-pagination__gap';
        gap.textContent = '…';
        gap.setAttribute('aria-hidden', 'true');
        fragment.append(gap);
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.mkPage = String(n);
      button.textContent = String(n);
      button.setAttribute('aria-label', options.pageLabel?.(n) ?? `Página ${n}`);
      if (n === page) button.setAttribute('aria-current', 'page');
      fragment.append(button);
      last = n;
    }
    pages.replaceChildren(fragment);
    if (hadFocus) pages.querySelector<HTMLButtonElement>('[aria-current]')?.focus();
    if (previous) scope.attr(previous, 'disabled', page === 1 ? '' : null);
    if (next) scope.attr(next, 'disabled', page === total ? '' : null);
  };
  const setPage = (value: number, notify = true) => {
    if (scope.disposed || !Number.isFinite(value)) return;
    const candidate = Math.max(1, Math.min(total, Math.round(value)));
    if (candidate === page) return;
    const focused = pages.contains(document.activeElement);
    page = candidate;
    render();
    if (focused) pages.querySelector<HTMLButtonElement>('[aria-current]')?.focus();
    if (notify) {
      options.onChange?.(page);
      root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { page, totalPages: total } }));
    }
  };
  scope.on(root, 'click', (event) => {
    const target = (event.target as Element).closest<HTMLButtonElement>('button');
    if (!target || target.disabled) return;
    if (target === previous) setPage(page - 1);
    else if (target === next) setPage(page + 1);
    else if (target.dataset.mkPage) setPage(Number(target.dataset.mkPage));
  });
  scope.on(root, 'keydown', (event) => {
    if (!(event.target instanceof HTMLButtonElement)) return;
    const to = event.key === 'ArrowRight' ? page + 1 : event.key === 'ArrowLeft' ? page - 1 : event.key === 'Home' ? 1 : event.key === 'End' ? total : null;
    if (to === null) return;
    event.preventDefault();
    setPage(to);
    pages.querySelector<HTMLButtonElement>('[aria-current]')?.focus();
  });
  scope.add(() => pages.replaceChildren(...original));
  render();
  return {
    setPage,
    setTotalPages(value) {
      if (scope.disposed || !Number.isFinite(value)) return;
      total = positive(value, 1);
      if (page > total) setPage(total);
      else render();
    },
    get page() { return page; },
    get totalPages() { return total; },
    destroy: () => scope.dispose(),
  };
}
