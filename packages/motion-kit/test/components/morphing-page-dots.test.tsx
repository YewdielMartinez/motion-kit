import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { createElement, createRef } from 'react';
import { createMorphingPageDots, type MorphingPageDotsInstance } from '../../src/components/morphing-page-dots/engine';
import { MorphingPageDots, type MorphingPageDotsProps } from '../../src/components/morphing-page-dots/react';
import { defineMorphingPageDots, type MkMorphingPageDotsElement } from '../../src/components/morphing-page-dots/element';
import { gsap } from '../../src/core/gsap';
import { media } from '../setup';
afterEach(() => { cleanup(); document.body.replaceChildren(); gsap.globalTimeline.getChildren().forEach((a) => a.kill()); media.reduced = false; });
function host() { const root = document.createElement('div'); document.body.append(root); return root; }
test('keyboard navigation wraps, uses roving focus and exposes the real controlled slide', () => {
  media.reduced = true; const root = host(); const change = vi.fn(); const dots = createMorphingPageDots(root, { count: 4, pageIds: ['a', 'b', 'c', 'd'], onChange: change }); const buttons = root.querySelectorAll('button');
  fireEvent.keyDown(buttons[0]!, { key: 'ArrowLeft' }); expect(dots.value).toBe(3); expect(document.activeElement).toBe(buttons[3]); expect(buttons[3]!.getAttribute('aria-current')).toBe('page'); expect(buttons[3]!.getAttribute('aria-controls')).toBe('d');
  fireEvent.keyDown(buttons[3]!, { key: 'Home' }); expect(dots.value).toBe(0); fireEvent.keyDown(buttons[0]!, { key: 'End' }); expect(dots.value).toBe(3); expect(change).toHaveBeenCalledTimes(3); dots.destroy();
});
test('rapid selections stretch and settle one blob; destroy restores authored DOM and semantics', () => {
  const root = host(); root.setAttribute('role', 'note'); const child = document.createElement('em'); child.textContent = 'Original'; root.append(child); const before = root.outerHTML;
  const dots = createMorphingPageDots(root, { count: 5 }); dots.setValue(4); dots.setValue(1); dots.setValue(3); gsap.globalTimeline.getChildren(false).forEach((a) => a.progress(1));
  expect(root.querySelectorAll('[data-mk-page-blob]')).toHaveLength(1); expect(root.querySelector<HTMLElement>('[data-mk-page-blob]')!.style.width).toBe('24px'); const blob = root.querySelector('[data-mk-page-blob]')!;
  dots.destroy(); expect(root.outerHTML).toBe(before); expect(root.firstChild).toBe(child); expect(gsap.getTweensOf(blob)).toHaveLength(0);
});
test('React controlled indices stay authoritative and rejects runtime engine children', () => {
  media.reduced = true; const first = createRef<MorphingPageDotsInstance>(); const second = createRef<MorphingPageDotsInstance>(); const change = vi.fn();
  const view = render(createElement(MorphingPageDots, { count: 3, value: 1, onChange: change, instanceRef: first, children: 'Injected', dangerouslySetInnerHTML: { __html: '<b>Injected</b>' } } as unknown as MorphingPageDotsProps));
  fireEvent.click(view.getAllByRole('button')[2]!); expect(change).toHaveBeenCalledWith(2); expect(first.current?.value).toBe(1); expect(view.container.textContent).not.toContain('Injected');
  view.rerender(<MorphingPageDots count={3} value={2} instanceRef={second} />); expect(first.current).toBeNull(); expect(second.current?.value).toBe(2); view.unmount(); expect(second.current).toBeNull();
});
test('disabled dots have native disabled controls and custom elements rebuild/disconnect cleanly', () => {
  media.reduced = true; const root = host(); const change = vi.fn(); const dots = createMorphingPageDots(root, { count: 3, disabled: true, onChange: change }); fireEvent.click(root.querySelectorAll('button')[1]!); expect(dots.value).toBe(0); expect(change).not.toHaveBeenCalled(); dots.destroy();
  defineMorphingPageDots(); const element = document.createElement('mk-morphing-page-dots') as MkMorphingPageDotsElement; element.setAttribute('count', '3'); document.body.append(element); element.instance?.setValue(1); element.setAttribute('label', 'Slides'); expect(element.instance?.value).toBe(1);
  element.querySelectorAll('button')[1]!.focus(); element.setAttribute('labels', '["First","Second","Third"]'); expect(document.activeElement).toBe(element.querySelectorAll('button')[1]);
  element.remove(); document.body.append(element); expect(element.instance?.value).toBe(1); element.setAttribute('value', '2'); expect(element.instance?.value).toBe(2); element.remove(); expect(element.childNodes).toHaveLength(0);
});
