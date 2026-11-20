import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { media } from './setup';
import { mount } from './helpers';
import { createDialog, gsap, releaseShared, shareBack, shareInto } from '../src';
import { sharedDefaults } from '../src/motion/shared';

type Rect = { left: number; top: number; width: number; height: number };
const rects = new Map<string, Rect>();

/** jsdom has no layout: boxes come from `data-role`, text runs from the role of the node's parent. */
beforeAll(() => {
  const full = (rect: Rect) => ({ ...rect, x: rect.left, y: rect.top, right: rect.left + rect.width, bottom: rect.top + rect.height, toJSON() {} });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const role = this.hasAttribute('data-mk-ghost') ? 'dialog' : ((this as HTMLElement).dataset.role ?? '');
    return full(rects.get(role) ?? { left: 0, top: 0, width: 0, height: 0 }) as DOMRect;
  });
  Object.defineProperty(Range.prototype, 'getBoundingClientRect', {
    configurable: true,
    value(this: Range) {
      const role = (this.startContainer.parentElement as HTMLElement).dataset.role ?? '';
      const base = rects.get(role);
      if (!base) return full({ left: 0, top: 0, width: 0, height: 0 });
      return full({ left: base.left + this.startOffset * 8, top: base.top, width: (this.endOffset - this.startOffset) * 8, height: 16 });
    },
  });
});

const flights = () => [...document.querySelectorAll<HTMLElement>('.mk-shared-flight')];
const pieces = () => flights().flatMap((flight) => [...flight.children] as HTMLElement[]);
/** Play every running animation to its end. */
const finish = () => gsap.globalTimeline.getChildren(true, true, true).forEach((animation) => animation.progress(1));

afterEach(() => {
  finish();
  document.body.innerHTML = '';
  media.reduced = false;
  rects.clear();
});

/** An opener with a shared name and a surface with the matching one. */
function stage(from: string, to: string, attributes = '', target = '') {
  rects.set('opener', { left: 40, top: 40, width: 220, height: 56 });
  rects.set('src', { left: 56, top: 48, width: 180, height: 20 });
  rects.set('dialog', { left: 300, top: 200, width: 420, height: 300 });
  rects.set('dst', { left: 332, top: 232, width: 300, height: 32 });
  const host = mount(
    `<button data-role="opener" id="opener"><span data-role="src" data-mk-shared="name" ${attributes}>${from}</span></button>` +
      `<div data-role="dialog" id="surface"><h2 data-role="dst" data-mk-shared="name" ${target}>${to}</h2></div>`,
  );
  return {
    host,
    origin: host.querySelector<HTMLElement>('#opener')!,
    surface: host.querySelector<HTMLElement>('#surface')!,
    source: host.querySelector<HTMLElement>('[data-role="src"]')!,
    target: host.querySelector<HTMLElement>('[data-role="dst"]')!,
  };
}

describe('shared pieces: split', () => {
  test('words: one inert copy per word, the real text hidden at home and invisible in the dialog', () => {
    const { origin, surface, source, target } = stage('Ana María López', 'Ana María López', 'data-mk-shared-split="words"');
    shareInto(origin, surface);
    expect(flights()).toHaveLength(1);
    expect(pieces().map((piece) => piece.textContent)).toEqual(['Ana', 'María', 'López']);
    const [flight] = flights();
    expect(flight.getAttribute('aria-hidden')).toBe('true');
    expect(flight.inert).toBe(true);
    expect(source.hasAttribute('data-mk-shared-hidden')).toBe(true);
    expect(target.style.opacity).toBe('0');
    // Each word starts at its own place (the run measured in the opener).
    expect(gsap.getProperty(pieces()[1], 'x')).toBe(56 + 4 * 8);
    finish();
    expect(flights()).toHaveLength(0);
    expect(target.style.opacity).toBe('');
    expect(source.hasAttribute('data-mk-shared-hidden')).toBe(true);
  });

  test('chars: one copy per character without the spaces', () => {
    const { origin, surface } = stage('Ana López', 'Ana López', 'data-mk-shared-split="chars"');
    shareInto(origin, surface);
    expect(pieces().map((piece) => piece.textContent).join('')).toBe('AnaLópez');
    expect(pieces()).toHaveLength(8);
  });

  test('auto: characters for short text, words beyond 24 characters', () => {
    let { origin, surface } = stage('Ana López', 'Ana López', 'data-mk-shared-split="auto"');
    shareInto(origin, surface);
    expect(pieces()).toHaveLength(8);
    releaseShared(origin);
    document.body.innerHTML = '';
    const long = 'Departamento de cardiología infantil';
    ({ origin, surface } = stage(long, long, 'data-mk-shared-split="auto"'));
    shareInto(origin, surface);
    expect(pieces().map((piece) => piece.textContent)).toEqual(['Departamento', 'de', 'cardiología', 'infantil']);
  });

  test('the piece lands on its place in the dialog, scaled to its size', () => {
    const { origin, surface, source, target } = stage('Ana López', 'Ana López', 'data-mk-shared-split="words"');
    source.style.fontSize = '14px';
    target.style.fontSize = '28px';
    shareInto(origin, surface, 0.7);
    finish();
    // Landing removes the copies; the flight ended where the dialog's own text is.
    expect(flights()).toHaveLength(0);
    expect(target.style.opacity).toBe('');
  });

  test('the dialog default applies to pieces that do not say, and a piece can opt out', () => {
    const { origin, surface, host } = stage('Ana López', 'Ana López');
    shareInto(origin, surface, 0.7, { split: 'words' });
    expect(pieces()).toHaveLength(2);
    releaseShared(origin);
    host.querySelector('[data-role="src"]')!.setAttribute('data-mk-shared-split', 'none');
    shareInto(origin, surface, 0.7, { split: 'words' });
    expect(pieces()).toHaveLength(1);
    expect(pieces()[0].textContent).toBe('Ana López');
  });

  test('--mk-dialog-shared-split and --mk-dialog-shared-stagger on the dialog are read, the option wins', () => {
    const { surface } = stage('a', 'a');
    surface.style.setProperty('--mk-dialog-shared-split', 'chars');
    surface.style.setProperty('--mk-dialog-shared-stagger', '20ms');
    expect(sharedDefaults(surface)).toEqual({ split: 'chars', stagger: 0.02 });
    expect(sharedDefaults(surface, { split: 'words', stagger: 0.05 })).toEqual({ split: 'words', stagger: 0.05 });
    surface.style.setProperty('--mk-dialog-shared-split', 'nonsense');
    expect(sharedDefaults(surface).split).toBe('none');
  });
});

describe('shared pieces: fallback and fade', () => {
  test('different word counts cross-fade instead: two copies, the opener one fading out', () => {
    const { origin, surface } = stage('Ana', 'Ana María López', 'data-mk-shared-split="words"');
    shareInto(origin, surface);
    expect(pieces().map((piece) => piece.textContent)).toEqual(['Ana', 'Ana María López']);
    expect(gsap.getProperty(pieces()[0], 'opacity')).toBe(1);
    expect(gsap.getProperty(pieces()[1], 'opacity')).toBe(0);
  });

  test('same count but other words also cross-fade (the text would change in flight)', () => {
    const { origin, surface } = stage('Ana López', 'Eva Ruiz', 'data-mk-shared-split="words"');
    shareInto(origin, surface);
    expect(pieces()).toHaveLength(2);
    expect(pieces().map((piece) => piece.textContent)).toEqual(['Ana López', 'Eva Ruiz']);
  });

  test('data-mk-shared-fade (on either piece) wins over a split', () => {
    const { origin, surface } = stage('AM', 'Ana María', 'data-mk-shared-split="words"', 'data-mk-shared-fade');
    shareInto(origin, surface);
    expect(pieces().map((piece) => piece.textContent)).toEqual(['AM', 'Ana María']);
  });

  test('fade copies carry no ids, shared keys or labels', () => {
    const { origin, surface, source, target } = stage('AM', 'Ana', 'data-mk-shared-fade id="x" aria-label="Iniciales"');
    shareInto(origin, surface);
    for (const copy of pieces()) {
      expect(copy.matches('[id], [aria-label], [data-mk-shared], [data-mk-shared-fade]')).toBe(false);
    }
    expect(source.id).toBe('x');
    expect(target.hasAttribute('data-mk-shared')).toBe(true);
  });
});

describe('shared pieces: closing, interruption, cleanup', () => {
  test('shareBack while shareInto is flying carries on with the same copies (no second layer)', () => {
    const { origin, surface, source } = stage('Ana López', 'Ana López', 'data-mk-shared-split="words"');
    shareInto(origin, surface);
    const first = pieces();
    gsap.globalTimeline.getChildren(true, true, true).forEach((animation) => animation.progress(0.4));
    shareBack(surface, origin);
    expect(flights()).toHaveLength(1);
    expect(pieces()).toEqual(first);
    expect(source.hasAttribute('data-mk-shared-hidden')).toBe(true);
    finish();
    expect(flights()).toHaveLength(0);
    expect(source.hasAttribute('data-mk-shared-hidden')).toBe(false);
  });

  test('closing: the pieces return to the opener and its text shows again', () => {
    const { origin, surface, source } = stage('Ana López', 'Ana López', 'data-mk-shared-split="words"');
    shareInto(origin, surface);
    finish();
    expect(source.hasAttribute('data-mk-shared-hidden')).toBe(true);
    shareBack(surface, origin);
    expect(pieces()).toHaveLength(2);
    finish();
    expect(flights()).toHaveLength(0);
    expect(source.hasAttribute('data-mk-shared-hidden')).toBe(false);
  });

  test('releaseShared drops copies in flight, shows the opener and clears the dialog piece', () => {
    const { origin, surface, source, target } = stage('Ana López', 'Ana López', 'data-mk-shared-split="chars"');
    shareInto(origin, surface);
    expect(flights()).toHaveLength(1);
    releaseShared(origin);
    expect(flights()).toHaveLength(0);
    expect(source.hasAttribute('data-mk-shared-hidden')).toBe(false);
    expect(target.style.opacity).toBe('');
  });

  test('reduced motion: no copies and no travel; a piece that asked to travel fades in, the others stay put', () => {
    media.reduced = true;
    const { origin, surface, source, target } = stage('Ana López', 'Ana López', 'data-mk-shared-split="words"');
    shareInto(origin, surface);
    expect(flights()).toHaveLength(0);
    expect(source.hasAttribute('data-mk-shared-hidden')).toBe(false);
    expect(target.style.opacity).toBe('0');
    finish();
    expect(target.style.opacity).toBe('');
    document.body.innerHTML = '';
    const plain = stage('Ana López', 'Ana López');
    shareInto(plain.origin, plain.surface);
    expect(plain.target.style.opacity).toBe('');
    expect(flights()).toHaveLength(0);
  });

  test('without a layout box (hidden opener) nothing is hidden and nothing flies', () => {
    const { origin, surface, source } = stage('Ana López', 'Ana López', 'data-mk-shared-split="words"');
    rects.delete('src');
    rects.delete('dst');
    shareInto(origin, surface);
    expect(flights()).toHaveLength(0);
    expect(source.hasAttribute('data-mk-shared-hidden')).toBe(false);
  });
});

describe('dialog with shared pieces', () => {
  function build(options = {}) {
    rects.set('opener', { left: 40, top: 40, width: 220, height: 56 });
    rects.set('src', { left: 56, top: 48, width: 180, height: 20 });
    rects.set('dialog', { left: 300, top: 200, width: 420, height: 300 });
    rects.set('dst', { left: 332, top: 232, width: 300, height: 32 });
    const host = mount(
      `<button id="opener" data-role="opener" data-mk-open="d"><span data-role="src" data-mk-shared="n">Ana López</span></button>` +
        `<dialog class="mk-dialog" id="d" data-role="dialog"><header data-mk-part="header"><h2 data-role="dst" data-mk-part="title" data-mk-shared="n">Ana López</h2></header><div data-mk-part="body"><p>x</p></div></dialog>`,
    );
    const dialog = host.querySelector('dialog')!;
    const opener = host.querySelector<HTMLElement>('#opener')!;
    return { dialog, opener, instance: createDialog(dialog, options), source: host.querySelector<HTMLElement>('[data-role="src"]')! };
  }

  test('sharedSplit travels split into the dialog, closes back, and destroy leaves nothing behind', () => {
    const { opener, instance, source } = build({ sharedSplit: 'words' });
    instance.open(opener);
    expect(pieces().map((piece) => piece.textContent)).toEqual(['Ana', 'López']);
    expect(source.hasAttribute('data-mk-shared-hidden')).toBe(true);
    finish();
    expect(flights()).toHaveLength(0);
    instance.close();
    expect(pieces().map((piece) => piece.textContent)).toEqual(['Ana', 'López']);
    instance.destroy();
    expect(flights()).toHaveLength(0);
    expect(source.hasAttribute('data-mk-shared-hidden')).toBe(false);
  });

  test('closing right after opening reuses the copies; destroy during the flight removes them', () => {
    const { opener, instance, source } = build({ sharedSplit: 'chars' });
    instance.open(opener);
    const count = pieces().length;
    expect(count).toBe(8);
    instance.close();
    expect(flights()).toHaveLength(1);
    expect(pieces()).toHaveLength(count);
    instance.destroy();
    expect(flights()).toHaveLength(0);
    expect(source.hasAttribute('data-mk-shared-hidden')).toBe(false);
  });

  test('an old copy folding away does not release the pieces of a dialog that opened again', () => {
    const { opener, instance, source } = build({ sharedSplit: 'words' });
    instance.open(opener);
    instance.close();
    instance.open(opener);
    // The first close's copy finishes now.
    finish();
    expect(source.hasAttribute('data-mk-shared-hidden')).toBe(true);
    instance.destroy();
  });

  test('reduced motion: the dialog opens without copies', () => {
    media.reduced = true;
    const { opener, instance } = build({ sharedSplit: 'words' });
    instance.open(opener);
    expect(flights()).toHaveLength(0);
    instance.destroy();
  });
});
