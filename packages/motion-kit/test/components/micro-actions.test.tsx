import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { gsap } from '../../src';
import { mount } from '../helpers';
import { media } from '../setup';
import { cardLength, detectBrand, formatNumber, luhn, parseExpiry } from '../../src/components/credit-card/card';
import { createCreditCard } from '../../src/components/credit-card/engine';
import { createHoldConfirm } from '../../src/components/hold-confirm/engine';
import { createLikeButton } from '../../src/components/like-button/engine';
import { LikeButton } from '../../src/components/like-button/react';
import { createNotificationBell } from '../../src/components/notification-bell/engine';
import { NotificationBell } from '../../src/components/notification-bell/react';

beforeEach(() => {
  media.reduced = true;
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
  vi.useRealTimers();
});

const type = (input: HTMLInputElement, value: string) => {
  input.focus();
  input.value = value;
  fireEvent.input(input);
};

describe('credit card helpers', () => {
  test('brands, grouping, Luhn and expiry', () => {
    expect(detectBrand('4242')).toBe('visa');
    expect(detectBrand('5555')).toBe('mastercard');
    expect(detectBrand('2223 0000')).toBe('mastercard');
    expect(detectBrand('3782')).toBe('amex');
    expect(detectBrand('6011')).toBe('discover');
    expect(detectBrand('9999')).toBe('unknown');
    expect(formatNumber('378282246310005')).toBe('3782 822463 10005');
    expect(formatNumber('42424242424242429999')).toBe('4242 4242 4242 4242');
    expect(cardLength('amex')).toBe(15);
    expect(luhn('4242424242424242')).toBe(true);
    expect(luhn('4242424242424241')).toBe(false);
    const now = new Date(2026, 9, 28);
    expect(parseExpiry('1', now).text).toBe('1');
    expect(parseExpiry('4', now).text).toBe('04/');
    expect(parseExpiry('1027', now)).toMatchObject({ text: '10/27', valid: true });
    expect(parseExpiry('10/26', now).valid).toBe(true);
    expect(parseExpiry('09/26', now).valid).toBe(false);
    expect(parseExpiry('13/30', now).valid).toBe(false);
  });
});

describe('credit card', () => {
  test('mirrors the fields on the card as text, flips for the CVC and completes once', () => {
    const root = mount('<form><div class="mk-credit-card"></div></form>').querySelector('div')!;
    const before = root.outerHTML;
    const states: unknown[] = [];
    const complete = vi.fn();
    const card = createCreditCard(root, { onChange: (state) => states.push(state), onComplete: complete });
    const field = (name: string) => root.querySelector<HTMLInputElement>(`[data-mk-card-field="${name}"]`)!;
    expect(field('number').getAttribute('autocomplete')).toBe('cc-number');
    expect(root.querySelector('[data-mk-card-visual]')!.getAttribute('aria-hidden')).toBe('true');
    type(field('number'), '4242424242424242');
    expect(field('number').value).toBe('4242 4242 4242 4242');
    expect(card.brand).toBe('visa');
    expect(root.querySelector('[data-mk-card-brand]')!.textContent).toBe('VISA');
    expect(root.querySelector('[data-mk-card-number]')!.textContent).toBe('4242 4242 4242 4242');
    type(field('name'), '<b>Ada</b> Lovelace');
    expect(root.querySelector('b')).toBeNull();
    expect(root.querySelector('[data-mk-card-name]')!.textContent).toBe('<B>ADA</B> LOVELACE');
    type(field('expiry'), '1230');
    expect(field('expiry').value).toBe('12/30');
    field('cvc').focus();
    expect(root.hasAttribute('data-mk-flipped')).toBe(true);
    type(field('cvc'), '12a3');
    expect(field('cvc').value).toBe('123');
    expect(card.valid).toBe(true);
    expect(complete).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(states)).not.toContain('4242');
    field('number').focus();
    expect(root.hasAttribute('data-mk-flipped')).toBe(false);
    card.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test('a wrong number is marked on blur and cleared once fixed', () => {
    const root = mount('<div></div>').firstElementChild as HTMLElement;
    const card = createCreditCard(root);
    const number = root.querySelector<HTMLInputElement>('[data-mk-card-field="number"]')!;
    type(number, '4242424242424241');
    fireEvent.blur(number);
    expect(number.getAttribute('aria-invalid')).toBe('true');
    expect(root.querySelector('[data-mk-card-error]')!.textContent).toMatch(/número/);
    type(number, '4242424242424242');
    expect(number.hasAttribute('aria-invalid')).toBe(false);
    card.destroy();
  });
});

describe('hold confirm', () => {
  const setup = (options = {}) => {
    const root = mount('<span><button>Eliminar</button></span>').firstElementChild as HTMLElement;
    const confirm = vi.fn();
    const hold = createHoldConfirm(root, { duration: 500, resetAfter: 300, onConfirm: confirm, ...options });
    return { root, button: root.querySelector('button')!, confirm, hold };
  };

  test('releasing early cancels; holding to the end confirms once and resets', () => {
    vi.useFakeTimers();
    const { button, confirm, hold } = setup();
    expect(button.getAttribute('aria-describedby')).toMatch(/^mk-hold-/);
    fireEvent.pointerDown(button, { button: 0 });
    vi.advanceTimersByTime(300);
    fireEvent.pointerUp(button);
    vi.advanceTimersByTime(500);
    expect(confirm).not.toHaveBeenCalled();
    fireEvent.pointerDown(button, { button: 0 });
    vi.advanceTimersByTime(500);
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(hold.confirmed).toBe(true);
    expect(button.hasAttribute('data-mk-confirmed')).toBe(true);
    expect(button.textContent).toContain('Confirmado');
    vi.advanceTimersByTime(300);
    expect(hold.confirmed).toBe(false);
    expect(button.textContent).toContain('Eliminar');
    hold.destroy();
  });

  test('Space held from the keyboard confirms; repeats do not restart; destroy cancels and restores', () => {
    vi.useFakeTimers();
    const { root, button, confirm, hold } = setup();
    const before = '<button>Eliminar</button>';
    fireEvent.keyDown(button, { key: ' ' });
    vi.advanceTimersByTime(250);
    fireEvent.keyDown(button, { key: ' ', repeat: true });
    vi.advanceTimersByTime(250);
    expect(confirm).toHaveBeenCalledTimes(1);
    fireEvent.keyUp(button, { key: ' ' });
    fireEvent.pointerDown(button, { button: 0 });
    hold.destroy();
    vi.advanceTimersByTime(1000);
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(root.innerHTML).toBe(before);
  });
});

describe('like button', () => {
  test('toggles aria-pressed and the count; reduced motion adds no particles', () => {
    const root = mount('<button></button>').firstElementChild as HTMLElement;
    const changes: unknown[] = [];
    const like = createLikeButton(root, { count: 9, onChange: (liked, count) => changes.push([liked, count]) });
    expect(root.getAttribute('aria-pressed')).toBe('false');
    root.click();
    expect(root.getAttribute('aria-pressed')).toBe('true');
    expect(root.querySelector('[data-mk-like-count]')!.textContent).toBe('10');
    expect(root.querySelector('[data-mk-burst]')).toBeNull();
    root.click();
    expect(like.count).toBe(9);
    expect(changes).toEqual([
      [true, 10],
      [false, 9],
    ]);
    like.destroy();
    expect(root.outerHTML).toBe('<button></button>');
  });

  test('with motion, the rolled count settles back to plain text', () => {
    media.reduced = false;
    const root = mount('<button></button>').firstElementChild as HTMLElement;
    const like = createLikeButton(root, { count: 9 });
    root.click();
    const counter = root.querySelector('[data-mk-like-count]')!;
    expect(counter.querySelector('[aria-hidden]')).not.toBeNull();
    for (const tween of gsap.globalTimeline.getChildren(false, true, true)) tween.progress(1);
    expect(counter.innerHTML).toBe('10');
    like.destroy();
  });

  test('React follows a controlled liked prop without calling onChange', () => {
    const change = vi.fn();
    const view = render(<LikeButton liked={false} count={3} onChange={change} />);
    const button = view.getByRole('button');
    view.rerender(<LikeButton liked count={3} onChange={change} />);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(change).not.toHaveBeenCalled();
    expect(button.textContent).toContain('Me gusta');
    view.unmount();
  });
});

describe('notification bell', () => {
  test('notify rings, counts, names and announces; the message leaves after its time; clear resets', () => {
    vi.useFakeTimers();
    const root = mount('<button></button>').firstElementChild as HTMLElement;
    const bell = createNotificationBell(root, { messageDuration: 1000 });
    expect(root.getAttribute('aria-label')).toBe('Notificaciones');
    expect(root.querySelector<HTMLElement>('[data-mk-bell-badge]')!.hidden).toBe(true);
    bell.notify('Nueva cita <b>10:00</b>');
    expect(root.getAttribute('aria-label')).toBe('Notificaciones, 1 sin leer');
    expect(root.querySelector('[data-mk-bell-badge]')!.textContent).toBe('1');
    expect(root.querySelector('[role="status"]')!.textContent).toContain('Nueva cita');
    const message = root.querySelector<HTMLElement>('[data-mk-bell-message]')!;
    expect(message.hidden).toBe(false);
    expect(message.querySelector('b')).toBeNull();
    vi.advanceTimersByTime(1000);
    expect(message.hidden).toBe(true);
    bell.setCount(150);
    expect(root.querySelector('[data-mk-bell-badge]')!.textContent).toBe('99+');
    bell.clear();
    expect(root.querySelector<HTMLElement>('[data-mk-bell-badge]')!.hidden).toBe(true);
    bell.destroy();
    expect(root.outerHTML).toBe('<button></button>');
  });

  test('React rings for a higher count and emits open on click', () => {
    const open = vi.fn();
    const view = render(<NotificationBell count={1} onOpen={open} />);
    const button = view.getByRole('button');
    view.rerender(<NotificationBell count={4} message="Pago recibido" onOpen={open} />);
    expect(button.getAttribute('aria-label')).toBe('Notificaciones, 4 sin leer');
    expect(view.container.querySelector('[data-mk-bell-message]')!.textContent).toBe('Pago recibido');
    act(() => button.click());
    expect(open).toHaveBeenCalledTimes(1);
    view.unmount();
  });
});
