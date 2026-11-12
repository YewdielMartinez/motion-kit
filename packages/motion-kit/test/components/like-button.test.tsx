import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { gsap } from '../../src/core/gsap';
import { media } from '../setup';
import * as engine from '../../src/components/like-button/engine';
import { LikeButton } from '../../src/components/like-button/react';
import { defineLikeButton, type MkLikeButtonElement } from '../../src/components/like-button/element';

vi.mock('../../src/components/like-button/engine', async (original) => {
  const actual = await original<typeof import('../../src/components/like-button/engine')>();
  return { ...actual, createLikeButton: vi.fn(actual.createLikeButton) };
});
const factory = vi.mocked(engine.createLikeButton);

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
  factory.mockClear();
  vi.restoreAllMocks();
  media.reduced = false;
});

const fill = (root: ParentNode) => root.querySelector<SVGPathElement>('[data-mk-part=fill]')!;
const running = (root: ParentNode) => gsap.getTweensOf([root.querySelector('[data-mk-like-icon]'), fill(root)]).filter((tween) => tween.isActive() || tween.progress() < 1);

describe('like button: label updates in place', () => {
  test('React: a new label renames the button without recreating it, so the like animation keeps running', () => {
    const view = render(<LikeButton count={12} label="Me gusta · 12" />);
    const button = view.getByRole('button');
    const icon = button.querySelector('[data-mk-like-icon]');
    expect(factory).toHaveBeenCalledTimes(1);
    button.click();
    expect(running(button).length).toBeGreaterThan(0);
    view.rerender(<LikeButton count={13} label="Me gusta · 13" />);
    expect(factory).toHaveBeenCalledTimes(1);
    expect(button.querySelector('[data-mk-like-icon]')).toBe(icon);
    expect(button.querySelector('.mk-sr-only')!.textContent).toBe('Me gusta · 13');
    expect(running(button).length).toBeGreaterThan(0);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    view.rerender(<LikeButton count={13} label="Me gusta · 13" hideCount />);
    expect(factory).toHaveBeenCalledTimes(1);
    expect(button.querySelector<HTMLElement>('[data-mk-like-count]')!.hidden).toBe(true);
  });

  test('element: label and hide-count attributes update the live instance', () => {
    defineLikeButton();
    const el = document.createElement('mk-like-button') as MkLikeButtonElement;
    el.setAttribute('count', '4');
    document.body.append(el);
    const instance = el.instance;
    el.querySelector('button')!.click();
    el.setAttribute('label', 'Favorito');
    el.setAttribute('hide-count', '');
    expect(el.instance).toBe(instance);
    expect(el.querySelector('.mk-sr-only')!.textContent).toBe('Favorito');
    expect(el.querySelector<HTMLElement>('[data-mk-like-count]')!.hidden).toBe(true);
    expect(el.liked).toBe(true);
    el.remove();
  });
});

describe('like button: initial state comes from CSS', () => {
  test('creating buttons calls no gsap.set and leaves the fill without inline transforms', () => {
    const set = vi.spyOn(gsap, 'set');
    const roots = [false, true].map((liked) => {
      const root = document.createElement('button');
      document.body.append(root);
      engine.createLikeButton(root, { liked, count: 3 });
      return root;
    });
    expect(set).not.toHaveBeenCalled();
    for (const root of roots) {
      expect(fill(root).getAttribute('style')).toBeNull();
      expect(fill(root).getAttribute('transform')).toBeNull();
    }
    expect(roots.map((root) => root.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
  });

  test('a finished animation hands the fill back to CSS; reduced motion clears an interrupted one', () => {
    const root = document.createElement('button');
    document.body.append(root);
    const like = engine.createLikeButton(root, { count: 1 });
    root.click();
    for (const tween of gsap.getTweensOf([root.querySelector('[data-mk-like-icon]'), fill(root)])) tween.progress(1);
    expect(fill(root).style.opacity).toBe('');
    root.click();
    expect(fill(root).style.opacity).toBe('1');
    media.reduced = true;
    like.setLiked(true);
    expect(fill(root).style.opacity).toBe('');
    expect(fill(root).getAttribute('transform')).toBeNull();
    expect(root.getAttribute('aria-pressed')).toBe('true');
    like.destroy();
    expect(root.outerHTML).toBe('<button></button>');
  });
});
