import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { createElement } from 'react';
import { gsap } from '../../src/core/gsap';
import { clean, mount } from '../helpers';
import { media } from '../setup';
import { BADGE_MARKS, CARD_MARKS } from '../../src/components/credit-card/brand-marks';
import { BRAND_LABELS, type CardBrand } from '../../src/components/credit-card/card';
import { createCreditCard } from '../../src/components/credit-card/engine';
import { defineCreditCard, MkCreditCardElement } from '../../src/components/credit-card/element';
import { CreditCard } from '../../src/components/credit-card/react';

defineCreditCard();
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
});

const setup = (options = {}) => {
  const root = mount('<form><div class="mk-credit-card"></div></form>').querySelector('div')!;
  const card = createCreditCard(root, options);
  const number = root.querySelector<HTMLInputElement>('[data-mk-card-field="number"]')!;
  const type = (value: string) => {
    number.focus();
    number.value = value;
    fireEvent.input(number);
  };
  const waves = () => [...root.querySelectorAll<HTMLElement>('[data-mk-card-wave]')];
  const faceWaves = (face: 'front' | 'back') => [...root.querySelectorAll<HTMLElement>(`[data-mk-card-face="${face}"] [data-mk-card-wave]`)];
  const logos = () => [...root.querySelectorAll<HTMLElement>('[data-mk-card-logo]')];
  return { root, card, number, type, waves, faceWaves, logos };
};

const BRANDS: Array<[Exclude<CardBrand, 'unknown'>, string]> = [
  ['visa', '4242'],
  ['mastercard', '5555'],
  ['amex', '3782'],
  ['discover', '6011'],
];

describe('brand marks', () => {
  test.each(BRANDS)('%s shows its mark on both faces and in the number field', (brand, digits) => {
    media.reduced = true;
    const { root, card, type, logos } = setup();
    type(digits);
    expect(card.brand).toBe(brand);
    expect(logos().map((logo) => logo.dataset.mkCardLogo)).toEqual([brand, brand, brand]);
    expect(root.querySelector('[data-mk-card-face="front"] [data-mk-card-mark] svg')).not.toBeNull();
    expect(root.querySelector('[data-mk-card-face="back"] [data-mk-card-mark] svg')).not.toBeNull();
    const badge = root.querySelector<HTMLElement>('[data-mk-card-label="number"] > [data-mk-card-field-brand]')!;
    expect(badge.getAttribute('aria-hidden')).toBe('true');
    expect(badge.querySelector('svg')).not.toBeNull();
    expect(root.querySelector('[data-mk-card-brand]')!.textContent).toBe(BRAND_LABELS[brand]);
    expect(root.dataset.mkBrand).toBe(brand);
    card.destroy();
  });

  test('marks are inline SVG, one per brand and place', () => {
    for (const set of [CARD_MARKS, BADGE_MARKS]) for (const [brand] of BRANDS) expect(set[brand]).toMatch(/^<svg [^>]*aria-hidden="true"/);
    expect(new Set(BRANDS.map(([brand]) => CARD_MARKS[brand])).size).toBe(4);
  });

  test('clearing the number removes them', () => {
    media.reduced = true;
    const { card, type, logos, waves } = setup();
    type('4242');
    type('');
    expect(card.brand).toBe('unknown');
    expect(logos()).toHaveLength(0);
    expect(waves()).toHaveLength(0);
    card.destroy();
  });

  test('a field of your own outside a marked label keeps working, without a badge', () => {
    media.reduced = true;
    const root = mount('<div><input data-mk-card-field="number" /></div>').firstElementChild as HTMLElement;
    const card = createCreditCard(root);
    const input = root.querySelector<HTMLInputElement>('[data-mk-card-field="number"]')!;
    input.value = '4242';
    fireEvent.input(input);
    expect(card.brand).toBe('visa');
    expect(root.querySelector('[data-mk-card-field-brand]')).toBeNull();
    expect(root.querySelectorAll('[data-mk-card-logo]')).toHaveLength(2);
    card.destroy();
  });
});

describe('brand morph', () => {
  test('a detected brand grows a wave on both faces, from the same corner of the card', () => {
    const { card, type, faceWaves } = setup();
    type('4');
    const [front] = faceWaves('front');
    const [back] = faceWaves('back');
    expect(front!.dataset.mkCardWave).toBe('visa');
    expect(back!.dataset.mkCardWave).toBe('visa');
    const tween = gsap.getTweensOf(front!)[0]!;
    expect(tween.vars.duration).toBe(0.75);
    expect(String(tween.vars.clipPath)).toContain('at 88% 14%');
    expect(String(gsap.getTweensOf(back!)[0]!.vars.clipPath)).toContain('at 12% 14%');
    card.destroy();
  });

  test('a new brand stacks on top, and the older wave goes when the new one has covered the card', () => {
    const { card, type, faceWaves } = setup();
    type('4');
    type('55');
    const stacked = faceWaves('front');
    expect(stacked.map((wave) => wave.dataset.mkCardWave)).toEqual(['visa', 'mastercard']);
    gsap.getTweensOf(stacked[1]!)[0]!.progress(1);
    expect(faceWaves('front').map((wave) => wave.dataset.mkCardWave)).toEqual(['mastercard']);
    card.destroy();
  });

  test('clearing the brand recedes every wave to the corner and removes it', () => {
    const { card, type, faceWaves, waves } = setup();
    type('4');
    gsap.getTweensOf(faceWaves('front')[0]!)[0]!.progress(1);
    type('');
    const [wave] = faceWaves('front');
    const tween = gsap.getTweensOf(wave!)[0]!;
    expect(String(tween.vars.clipPath)).toContain('circle(0px');
    tween.progress(1);
    expect(faceWaves('front')).toHaveLength(0);
    expect(waves()).toHaveLength(1);
    card.destroy();
  });

  test('deleting mid-wave interrupts it without waiting', () => {
    const { card, type, faceWaves } = setup();
    type('4');
    const growing = gsap.getTweensOf(faceWaves('front')[0]!)[0]!;
    type('');
    expect(growing.isActive()).toBe(false);
    expect(card.brand).toBe('unknown');
    card.destroy();
  });

  test('morph: false and reduced motion swap at once', () => {
    for (const [options, reduced] of [[{ morph: false }, false], [{}, true]] as const) {
      media.reduced = reduced;
      const { card, type, faceWaves } = setup(options);
      type('4');
      type('55');
      const waves = faceWaves('front');
      expect(waves.map((wave) => wave.dataset.mkCardWave)).toEqual(['mastercard']);
      expect(gsap.getTweensOf(waves[0]!)).toHaveLength(0);
      card.destroy();
    }
  });

  test('a number already in the field is painted at once', () => {
    const root = mount('<div><label data-mk-card-label="number"><span>N</span><input data-mk-card-field="number" value="4242"></label></div>').firstElementChild as HTMLElement;
    const card = createCreditCard(root);
    const wave = root.querySelector<HTMLElement>('[data-mk-card-face="front"] [data-mk-card-wave]')!;
    expect(wave.dataset.mkCardWave).toBe('visa');
    expect(gsap.getTweensOf(wave)).toHaveLength(0);
    card.destroy();
  });

  test.each([false, true])('destroy mid-morph stops the waves and restores the DOM (reduced: %s)', (reduced) => {
    media.reduced = reduced;
    const root = mount('<form><div class="mk-credit-card"></div></form>').querySelector('div')!;
    const before = root.outerHTML;
    const card = createCreditCard(root);
    const number = root.querySelector<HTMLInputElement>('[data-mk-card-field="number"]')!;
    number.value = '4242';
    fireEvent.input(number);
    const waves = [...root.querySelectorAll<HTMLElement>('[data-mk-card-wave], [data-mk-card-logo]')];
    expect(waves.length).toBeGreaterThan(0);
    card.destroy();
    card.destroy();
    expect(clean(root.outerHTML)).toBe(before);
    for (const wave of waves) expect(gsap.getTweensOf(wave)).toHaveLength(0);
  });
});

describe('setValues', () => {
  test('formats, detects the brand, emits without card data and keeps the latest number', () => {
    media.reduced = true;
    const states: unknown[] = [];
    const { root, card, number } = setup({ onChange: (state: unknown) => states.push(state) });
    card.setValues({ number: '4242 4242 4242 4242' });
    expect(number.value).toBe('4242 4242 4242 4242');
    expect(card.brand).toBe('visa');
    card.setValues({ number: '5555 5555 5555 4444' });
    expect(card.values.number).toBe('5555555555554444');
    expect(root.querySelector('[data-mk-card-number]')!.textContent).toBe('5555 5555 5555 4444');
    expect(JSON.stringify(states)).not.toContain('5555');
    expect(states).toHaveLength(2);
    card.setValues({ number: '378282246310005', name: 'Ada', expiry: '1230', cvc: '1234' });
    expect(number.value).toBe('3782 822463 10005');
    expect(card.valid).toBe(true);
    card.destroy();
  });

  test('animate: false paints the brand without a wave', () => {
    const { card, faceWaves } = setup();
    card.setValues({ number: '4242' }, false);
    expect(gsap.getTweensOf(faceWaves('front')[0]!)).toHaveLength(0);
    card.destroy();
  });

  test('after destroy it does nothing', () => {
    const { card, number } = setup();
    card.destroy();
    card.setValues({ number: '4242' });
    expect(number.isConnected).toBe(false);
  });
});

describe('element and React', () => {
  test('changing an attribute recreates the engine and keeps what was typed', () => {
    media.reduced = true;
    const element = document.createElement('mk-credit-card') as MkCreditCardElement;
    document.body.append(element);
    element.setValues({ number: '4242 4242 4242 4242', name: 'Ada' });
    const instance = element.instance;
    element.setAttribute('wave-duration', '1.2');
    expect(element.instance).not.toBe(instance);
    expect(element.values).toMatchObject({ number: '4242424242424242', name: 'Ada' });
    expect(element.brand).toBe('visa');
    expect(element.querySelector('[data-mk-card-field="number"]')).toHaveProperty('value', '4242 4242 4242 4242');
    expect(element.querySelector('[data-mk-card-wave]')).not.toBeNull();
    element.setAttribute('morph', 'false');
    expect(element.instance).not.toBe(null);
    expect(element.brand).toBe('visa');
  });

  test('React writes its sizes as custom properties and keeps the typed card when it recreates', () => {
    media.reduced = true;
    const instanceRef = { current: null as ReturnType<typeof createCreditCard> | null };
    const props = { instanceRef, cardWidth: 300, radius: 12, textColor: '#fff', 'data-testid': 'card' };
    const view = render(createElement(CreditCard, props));
    const root = view.getByTestId('card');
    expect(root.style.getPropertyValue('--mk-card-width')).toBe('300px');
    expect(root.style.getPropertyValue('--mk-card-radius')).toBe('12px');
    expect(root.style.getPropertyValue('--mk-card-text')).toBe('#fff');
    instanceRef.current!.setValues({ number: '4242 4242 4242 4242' });
    view.rerender(createElement(CreditCard, { ...props, waveDuration: 1 }));
    expect(instanceRef.current!.values.number).toBe('4242424242424242');
    expect(instanceRef.current!.brand).toBe('visa');
  });

  test('React callbacks stay current and carry no card data', () => {
    media.reduced = true;
    const first = vi.fn();
    const latest = vi.fn();
    const instanceRef = { current: null as ReturnType<typeof createCreditCard> | null };
    const view = render(createElement(CreditCard, { instanceRef, onChange: first }));
    view.rerender(createElement(CreditCard, { instanceRef, onChange: latest }));
    instanceRef.current!.setValues({ number: '4242' });
    expect(first).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledExactlyOnceWith({ brand: 'visa', complete: false, valid: false });
  });
});
