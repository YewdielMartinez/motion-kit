import { afterEach, describe, expect, test, vi } from 'vitest';
import { fireEvent } from '@testing-library/dom';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { mount } from '../helpers';
import { media } from '../setup';
import { gsap } from '../../src/core/gsap';
import { createPagination } from '../../src/components/pagination/engine';
import { Pagination } from '../../src/components/pagination/react';

afterEach(() => { cleanup(); document.body.innerHTML = ''; });
const markup = '<nav aria-label="Pages"><button data-mk-pagination-previous>Previous</button><span data-mk-pagination-pages><i>Fallback</i></span><button data-mk-pagination-next>Next</button></nav>';
const setup = () => {
  const root = mount(markup).firstElementChild as HTMLElement;
  return { root, pages: root.querySelector<HTMLElement>('[data-mk-pagination-pages]')!, previous: root.querySelector<HTMLButtonElement>('[data-mk-pagination-previous]')!, next: root.querySelector<HTMLButtonElement>('[data-mk-pagination-next]')! };
};

describe('pagination', () => {
  test('a pill glides under the current page; numbers that stay move to their new place and new ones pop in', () => {
    const { root, pages } = setup();
    const instance = createPagination(root, { totalPages: 20, page: 5 });
    const indicator = pages.querySelector<HTMLElement>('[data-mk-pagination-indicator]')!;
    expect(indicator.getAttribute('aria-hidden')).toBe('true');
    expect(root.hasAttribute('data-mk-glide')).toBe(true);
    instance.setPage(6);
    // One pill, kept across renders (it glides from where it was).
    expect(pages.querySelectorAll('[data-mk-pagination-indicator]')).toHaveLength(1);
    expect(pages.querySelector('[data-mk-pagination-indicator]')).toBe(indicator);
    instance.destroy();
    expect(pages.innerHTML).toBe('<i>Fallback</i>');
  });

  test('with motion, a new number enters with a pop and the arrows nudge', () => {
    media.reduced = false;
    try {
      const { root, pages, next } = setup();
      const instance = createPagination(root, { totalPages: 20, page: 5 });
      next.click();
      const entering = pages.querySelector<HTMLElement>('[data-mk-page="7"]')!;
      expect(gsap.getTweensOf(entering).length).toBeGreaterThan(0);
      expect(gsap.getTweensOf(next).length).toBeGreaterThan(0);
      instance.destroy();
    } finally {
      media.reduced = false;
    }
  });

  test('renders bounded ellipsis windows and native page buttons for large totals', () => {
    const { root, pages } = setup();
    const instance = createPagination(root, { totalPages: 1000000, page: 500, siblings: 1, pageLabel: (page) => 'Go to ' + page });
    expect([...pages.querySelectorAll('button')].map((button) => button.textContent)).toEqual(['1', '499', '500', '501', '1000000']);
    expect(pages.querySelectorAll('.mk-pagination__gap')).toHaveLength(2);
    expect(pages.querySelector('[aria-current="page"]')!.getAttribute('aria-label')).toBe('Go to 500');
    for (const gap of pages.querySelectorAll('.mk-pagination__gap')) expect(gap.getAttribute('aria-hidden')).toBe('true');
    instance.destroy();
  });

  test('keyboard moves selection/focus across rerenders and respects first/last boundaries', () => {
    const { root, pages, previous, next } = setup();
    const onChange = vi.fn();
    const instance = createPagination(root, { totalPages: 8, page: 3, onChange });
    (pages.querySelector('[aria-current]') as HTMLElement).focus();
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(instance.page).toBe(4);
    expect(document.activeElement).toBe(pages.querySelector('[aria-current]'));
    fireEvent.keyDown(document.activeElement!, { key: 'Home' });
    expect(instance.page).toBe(1);
    expect(previous.disabled).toBe(true);
    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(instance.page).toBe(8);
    expect(next.disabled).toBe(true);
    next.click();
    expect(onChange.mock.calls.map(([page]) => page)).toEqual([4, 1, 8]);
    instance.destroy();
  });

  test('reducing total clamps invalid page and preserves focus when the current page remains valid', () => {
    const { root, pages } = setup();
    const onChange = vi.fn();
    const instance = createPagination(root, { totalPages: 20, page: 18, onChange });
    (pages.querySelector('[aria-current]') as HTMLElement).focus();
    instance.setTotalPages(8);
    expect(instance.page).toBe(8);
    expect(document.activeElement).toBe(pages.querySelector('[aria-current]'));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(8);
    instance.setPage(3);
    instance.setTotalPages(5);
    expect(instance.page).toBe(3);
    expect(document.activeElement).toBe(pages.querySelector('[aria-current]'));
    instance.destroy();
  });

  test('destroy restores original child identity and button attributes, and disables the instance', () => {
    const { root, pages, next } = setup();
    const before = root.outerHTML;
    const original = pages.firstChild;
    const onChange = vi.fn();
    const instance = createPagination(root, { totalPages: 4, onChange });
    instance.setPage(2, false);
    expect(onChange).not.toHaveBeenCalled();
    instance.destroy();
    instance.destroy();
    expect(root.outerHTML).toBe(before);
    expect(pages.firstChild).toBe(original);
    next.click();
    instance.setPage(3);
    instance.setTotalPages(2);
    expect(onChange).not.toHaveBeenCalled();
    expect(root.outerHTML).toBe(before);
  });

  test('React preserves an uncontrolled selected page across total changes and controlled page takes precedence', () => {
    const view = render(createElement(Pagination, { totalPages: 20 }));
    for (let index = 0; index < 3; index++) fireEvent.click(view.getByRole('button', { name: 'Página siguiente' }));
    const current = () => view.container.querySelector('[aria-current="page"]')!.textContent;
    expect(current()).toBe('4');
    view.rerender(createElement(Pagination, { totalPages: 10 }));
    expect(current()).toBe('4');
    view.rerender(createElement(Pagination, { totalPages: 2 }));
    expect(current()).toBe('2');
    view.rerender(createElement(Pagination, { totalPages: 2, page: 1 }));
    expect(current()).toBe('1');
  });
});
