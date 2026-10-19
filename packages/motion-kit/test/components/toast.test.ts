import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createToaster, getToasts, toast, toastTimers } from '../../src';
import { defineElements } from '../../src/elements';

beforeEach(() => toast.clear());
afterEach(() => {
  toast.clear();
  document.body.innerHTML = '';
  media.reduced = false;
  vi.useRealTimers();
});

describe('toast store', () => {
  test('adds toasts and makes room past five', () => {
    const ids = Array.from({ length: 6 }, (_, i) => toast(`t${i}`));
    expect(ids).toHaveLength(6);
    const items = getToasts();
    expect(items).toHaveLength(6);
    expect(items[0]!.closing).toBe(true);
    expect(items.filter((item) => !item.closing)).toHaveLength(5);
  });

  test('dismiss marks it closing; timers dismiss, pause and resume', () => {
    vi.useFakeTimers();
    const id = toast('hola', { duration: 1000 });
    toast.dismiss(id);
    expect(getToasts()[0]!.closing).toBe(true);
    toast.clear();
    const timed = toast('tiempo', { duration: 1000 });
    toastTimers.start(timed, 1000);
    vi.advanceTimersByTime(600);
    toastTimers.pause(timed);
    vi.advanceTimersByTime(2000);
    expect(getToasts()[0]!.closing).toBe(false);
    toastTimers.resume(timed);
    vi.advanceTimersByTime(399);
    expect(getToasts()[0]!.closing).toBe(false);
    vi.advanceTimersByTime(2);
    expect(getToasts()[0]!.closing).toBe(true);
  });
});

describe('toaster', () => {
  test('draws a card per toast with message, tone icon and dismiss', () => {
    media.reduced = true;
    const host = mount('<div class="mk-toaster"></div>').firstElementChild as HTMLElement;
    const toaster = createToaster(host, { labels: { dismiss: 'Quitar' } });
    expect(host.getAttribute('role')).toBe('status');
    toast('Copiado');
    toast('Algo falló', { tone: 'error' });
    const cards = host.querySelectorAll('.mk-toast');
    expect(cards).toHaveLength(2);
    expect(cards[0]!.querySelector('.mk-toast__message')!.textContent).toBe('Copiado');
    expect(cards[1]!.getAttribute('data-mk-tone')).toBe('error');
    expect(cards[0]!.querySelector('svg')).not.toBeNull();
    expect(cards[0]!.querySelector('[data-mk-toast-dismiss]')!.getAttribute('aria-label')).toBe('Quitar');
    cards[0]!.querySelector<HTMLElement>('[data-mk-toast-dismiss]')!.click();
    expect(host.querySelectorAll('.mk-toast')).toHaveLength(1);
    expect(getToasts()).toHaveLength(1);
    toaster.destroy();
  });

  test('an action runs and closes its toast; destroy stops rendering', () => {
    media.reduced = true;
    const host = mount('<div class="mk-toaster"></div>').firstElementChild as HTMLElement;
    const toaster = createToaster(host);
    const onClick = vi.fn();
    toast('Borrado', { action: { label: 'Deshacer', onClick } });
    host.querySelector<HTMLElement>('[data-mk-toast-action]')!.click();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(host.querySelector('.mk-toast')).toBeNull();
    toaster.destroy();
    expect(host.hasAttribute('role')).toBe(false);
    toast('después');
    expect(host.querySelector('.mk-toast')).toBeNull();
  });

  test('with motion, a new card enters and its letters are split for the reveal', () => {
    const host = mount('<div class="mk-toaster"></div>').firstElementChild as HTMLElement;
    const toaster = createToaster(host);
    toast('Hola');
    const message = host.querySelector('.mk-toast__message')!;
    expect(message.querySelectorAll(':scope > span > span')).toHaveLength(4);
    toaster.destroy();
    expect(host.children).toHaveLength(0);
  });

  test('<mk-toaster> renders the shared store', () => {
    media.reduced = true;
    defineElements(['mk-toaster']);
    const host = mount('<mk-toaster dismiss-label="Cerrar aviso"></mk-toaster>');
    toast('Desde el elemento');
    expect(host.querySelector('.mk-toast__message')!.textContent).toBe('Desde el elemento');
    host.firstElementChild!.remove();
    expect(host.querySelector('.mk-toaster')).toBeNull();
  });
});
