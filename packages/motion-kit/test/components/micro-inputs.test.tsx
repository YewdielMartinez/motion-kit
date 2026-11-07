import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import { scorePassword } from '../../src/components/password-strength/score';
import { createPasswordStrength } from '../../src/components/password-strength/engine';
import { createScratchCard } from '../../src/components/scratch-card/engine';
import { createStarRating } from '../../src/components/star-rating/engine';
import { StarRating } from '../../src/components/star-rating/react';
import { createSwipeActions } from '../../src/components/swipe-actions/engine';
import { SwipeActions } from '../../src/components/swipe-actions/react';

beforeEach(() => {
  media.reduced = true;
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
  vi.useRealTimers();
});

describe('password strength', () => {
  test("hides Edge's own reveal button, so the field has one eye", async () => {
    const { readFileSync } = await import('node:fs');
    const { resolve } = await import('node:path');
    const css = readFileSync(resolve(__dirname, '../../src/components/password-strength/password-strength.css'), 'utf8');
    expect(css).toMatch(/\[data-mk-password\]::-ms-reveal[\s\S]*?display:\s*none/);
  });

  test('scores grow with length and variety; common passwords, runs and repeats drop', () => {
    expect(scorePassword('').score).toBe(0);
    expect(scorePassword('password').score).toBe(0);
    expect(scorePassword('abc').score).toBeLessThanOrEqual(1);
    expect(scorePassword('Tr7#kq').score).toBeLessThanOrEqual(1);
    const fair = scorePassword('caballo7mesa').score;
    const strong = scorePassword('Caballo7-Mesa!luna').score;
    expect(strong).toBeGreaterThan(fair);
    expect(strong).toBe(4);
    expect(scorePassword('Aaaa1111!!!!bbbb').score).toBeLessThan(4);
    expect(scorePassword('Caballo7-Mesa!luna').checks).toEqual({ length: true, lower: true, upper: true, number: true, symbol: true });
  });

  test('meter, label and checks follow the input; the toggle shows and hides; destroy restores the field', () => {
    vi.useFakeTimers();
    const root = mount('<div><input type="password" name="pw" aria-label="Contraseña"></div>').firstElementChild as HTMLElement;
    const before = root.innerHTML;
    const strength = createPasswordStrength(root, { requireScore: 3 });
    const input = root.querySelector('input')!;
    input.value = 'caballo';
    fireEvent.input(input);
    expect(root.dataset.mkScore).toBe(String(strength.score));
    expect(root.querySelector('[data-mk-password-label]')!.textContent).toBe(scorePassword('caballo').label);
    expect(input.validationMessage).toMatch(/fuerte/);
    input.value = 'Caballo7-Mesa!luna';
    fireEvent.input(input);
    expect(strength.score).toBe(4);
    expect(root.querySelectorAll('[data-mk-check][data-mk-met]').length).toBe(5);
    expect(input.validationMessage).toBe('');
    vi.advanceTimersByTime(700);
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Fortaleza: Muy fuerte');
    const toggle = root.querySelector<HTMLButtonElement>('[data-mk-password-toggle]')!;
    toggle.click();
    expect(input.type).toBe('text');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(toggle.getAttribute('aria-label')).toBe('Ocultar contraseña');
    strength.destroy();
    expect(root.innerHTML).toBe(before);
    expect(input.type).toBe('password');
  });
});

describe('scratch card', () => {
  test('without a canvas the cover is CSS; Revelar reveals once, un-inerts the content and announces', () => {
    const root = mount('<div><div data-mk-scratch-content>CÓDIGO <b>X</b></div></div>').firstElementChild as HTMLElement;
    const before = root.innerHTML;
    const reveal = vi.fn();
    const card = createScratchCard(root, { onReveal: reveal });
    const content = root.querySelector<HTMLElement>('[data-mk-scratch-content]')!;
    expect(content.inert).toBe(true);
    expect(root.querySelector('[data-mk-scratch-fallback]')!.textContent).toBe('Rasca aquí');
    root.querySelector<HTMLButtonElement>('[data-mk-scratch-reveal]')!.click();
    card.reveal();
    expect(reveal).toHaveBeenCalledTimes(1);
    expect(card.revealed).toBe(true);
    expect(content.inert).toBe(false);
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Premio revelado');
    card.reset();
    expect(content.inert).toBe(true);
    card.destroy();
    expect(root.innerHTML).toBe(before);
  });

  test('without authored content the children are wrapped and given back', () => {
    const root = mount('<div><p>Premio</p></div>').firstElementChild as HTMLElement;
    const card = createScratchCard(root);
    expect(root.querySelector('[data-mk-scratch-content] p')).not.toBeNull();
    card.destroy();
    expect(root.innerHTML).toBe('<p>Premio</p>');
  });
});

describe('star rating', () => {
  test('radios choose, label follows, hover previews, allowClear clears, readonly reads its value', () => {
    const root = mount('<div></div>').firstElementChild as HTMLElement;
    const change = vi.fn();
    const rating = createStarRating(root, { value: 2, name: 'stars', allowClear: true, onChange: change });
    const inputs = root.querySelectorAll<HTMLInputElement>('input[type="radio"]');
    expect(inputs.length).toBe(5);
    expect(inputs[1]!.checked).toBe(true);
    expect(root.querySelector('[role="radiogroup"]')!.getAttribute('aria-label')).toBe('Valoración');
    expect(root.querySelector('[data-mk-star-label]')!.textContent).toBe('Regular');
    inputs[4]!.click();
    expect(rating.value).toBe(5);
    expect(change).toHaveBeenLastCalledWith(5);
    expect(root.querySelector('[data-mk-star-label]')!.textContent).toBe('Excelente');
    fireEvent.pointerOver(root.querySelectorAll('[data-mk-star]')[2]!);
    expect(root.dataset.mkPreview).toBe('3');
    fireEvent.pointerLeave(root.querySelector('[data-mk-stars]')!);
    expect(root.hasAttribute('data-mk-preview')).toBe(false);
    fireEvent.pointerDown(inputs[4]!);
    inputs[4]!.click();
    expect(rating.value).toBe(0);
    expect(change).toHaveBeenLastCalledWith(0);
    rating.destroy();
    expect(root.innerHTML).toBe('');
    const fixed = createStarRating(root, { readonly: true, value: 4.5 });
    expect(root.querySelector('[role="img"]')!.getAttribute('aria-label')).toMatch(/4[.,]5 de 5/);
    expect(root.querySelectorAll<HTMLElement>('[data-mk-star]')[4]!.style.getPropertyValue('--mk-star-fill')).toBe('50.0%');
    fixed.destroy();
  });

  test('React follows a controlled value', () => {
    const view = render(<StarRating value={1} />);
    view.rerender(<StarRating value={4} />);
    expect(view.container.querySelectorAll<HTMLInputElement>('input')[3]!.checked).toBe(true);
    view.unmount();
  });
});

describe('swipe actions', () => {
  const list = () =>
    mount(
      '<ul><li data-mk-swipe-row id="r1"><div data-mk-swipe-actions="left"><button data-mk-swipe-action="archive">A</button></div><div data-mk-swipe-content tabindex="0">Uno</div><div data-mk-swipe-actions="right"><button data-mk-swipe-action="delete" data-mk-swipe-remove>X</button></div></li><li data-mk-swipe-row id="r2"><div data-mk-swipe-content>Dos</div><div data-mk-swipe-actions="right"><button data-mk-swipe-action="mute">M</button></div></li></ul>',
    ).firstElementChild as HTMLElement;
  const rect = (width: number) => () => ({ x: 0, y: 0, top: 0, left: 0, right: width, bottom: 60, width, height: 60, toJSON() {} }) as DOMRect;

  test('a drag past half the actions opens the row; one row open at a time; Escape closes', () => {
    const root = list();
    for (const actions of root.querySelectorAll<HTMLElement>('[data-mk-swipe-actions]')) actions.getBoundingClientRect = rect(80);
    for (const row of root.querySelectorAll<HTMLElement>('[data-mk-swipe-row]')) row.getBoundingClientRect = rect(400);
    const swipe = createSwipeActions(root);
    const face = root.querySelector<HTMLElement>('#r1 [data-mk-swipe-content]')!;
    fireEvent.pointerDown(face, { button: 0, clientX: 300, clientY: 10, pointerId: 1 });
    fireEvent.pointerMove(face, { clientX: 250, clientY: 12, pointerId: 1 });
    fireEvent.pointerUp(face, { clientX: 250, clientY: 12, pointerId: 1 });
    expect(swipe.openRow).toBe(root.querySelector('#r1'));
    expect(root.querySelector('#r1')!.getAttribute('data-mk-open')).toBe('right');
    swipe.open(root.querySelector<HTMLElement>('#r2')!, 'right');
    expect(root.querySelector('#r1')!.hasAttribute('data-mk-open')).toBe(false);
    fireEvent.keyDown(root, { key: 'Escape' });
    expect(swipe.openRow).toBeNull();
    swipe.destroy();
  });

  test('a vertical drag is ignored; a long swipe runs the primary action and folds a removable row', () => {
    const root = list();
    for (const actions of root.querySelectorAll<HTMLElement>('[data-mk-swipe-actions]')) actions.getBoundingClientRect = rect(80);
    for (const row of root.querySelectorAll<HTMLElement>('[data-mk-swipe-row]')) row.getBoundingClientRect = rect(400);
    const actions: string[] = [];
    const swipe = createSwipeActions(root, { onAction: (action) => actions.push(action) });
    const face = root.querySelector<HTMLElement>('#r1 [data-mk-swipe-content]')!;
    fireEvent.pointerDown(face, { button: 0, clientX: 300, clientY: 10, pointerId: 1 });
    fireEvent.pointerMove(face, { clientX: 298, clientY: 80, pointerId: 1 });
    fireEvent.pointerUp(face, { clientX: 298, clientY: 80, pointerId: 1 });
    expect(swipe.openRow).toBeNull();
    fireEvent.pointerDown(face, { button: 0, clientX: 380, clientY: 10, pointerId: 2 });
    fireEvent.pointerMove(face, { clientX: 100, clientY: 12, pointerId: 2 });
    expect(root.querySelector('#r1')!.hasAttribute('data-mk-armed')).toBe(true);
    fireEvent.pointerUp(face, { clientX: 100, clientY: 12, pointerId: 2 });
    expect(actions).toEqual(['delete']);
    expect(root.querySelector<HTMLElement>('#r1')!.style.height).toBe('0px');
    swipe.destroy();
    expect(root.querySelector<HTMLElement>('#r1')!.hasAttribute('style')).toBe(false);
  });

  test('focusing an action opens its row; clicking it runs and closes; React rows work', () => {
    const root = list();
    const actions: string[] = [];
    const swipe = createSwipeActions(root, { onAction: (action) => actions.push(action) });
    const archive = root.querySelector<HTMLButtonElement>('[data-mk-swipe-action="archive"]')!;
    archive.focus();
    expect(swipe.openRow).toBe(root.querySelector('#r1'));
    archive.click();
    expect(actions).toEqual(['archive']);
    expect(swipe.openRow).toBeNull();
    swipe.destroy();
    const ran = vi.fn();
    const view = render(
      <SwipeActions onAction={ran}>
        <SwipeActions.Row right={[{ id: 'pin', label: 'Fijar' }]}>Correo</SwipeActions.Row>
      </SwipeActions>,
    );
    act(() => view.getByRole('button', { name: 'Fijar' }).click());
    expect(ran).toHaveBeenCalledWith('pin', expect.any(HTMLElement));
    view.unmount();
  });
});
