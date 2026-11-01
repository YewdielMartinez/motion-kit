import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { createElement, createRef } from 'react';
import { createHandwritingText, type HandwritingTextInstance } from '../../src/components/handwriting-text/engine';
import { HandwritingText, type HandwritingTextProps } from '../../src/components/handwriting-text/react';
import { defineHandwritingText, type MkHandwritingTextElement } from '../../src/components/handwriting-text/element';
import { gsap } from '../../src/core/gsap';
import { media } from '../setup';
afterEach(() => { cleanup(); document.body.replaceChildren(); gsap.globalTimeline.getChildren().forEach((a) => a.kill()); media.reduced = false; });
const host = () => { const root = document.createElement('span'); document.body.append(root); return root; };

test('draws actual sequential pen paths and keeps the complete original text accessible', () => {
  const root = host(); const complete = vi.fn();
  const drawing = createHandwritingText(root, { text: 'Make it move.', onComplete: complete });
  const paths = [...root.querySelectorAll('path')];
  expect(paths.length).toBeGreaterThan(10);
  expect(paths.every((path) => path.getAttribute('pathLength') === '1')).toBe(true);
  expect(root.getAttribute('aria-label')).toBe('Make it move.');
  expect(Number(gsap.getProperty(paths[paths.length - 1]!, 'strokeDashoffset'))).toBe(1);
  gsap.globalTimeline.getChildren(false).forEach((a) => a.progress(1));
  expect(Number(gsap.getProperty(paths[paths.length - 1]!, 'strokeDashoffset'))).toBe(0);
  expect(complete).toHaveBeenCalledOnce();
  drawing.replay(); drawing.destroy();
  expect(gsap.getTweensOf(paths)).toHaveLength(0);
});
test('reduced motion draws immediately, preserves unsupported symbols and supports an empty value', () => {
  media.reduced = true; const root = host(); const drawing = createHandwritingText(root, { text: 'Sí ✨' });
  expect(root.querySelector('text')?.textContent).toBe('✨');
  expect(root.getAttribute('aria-label')).toBe('Sí ✨');
  drawing.setText(''); expect(root.querySelector('path')).toBeNull(); expect(root.hasAttribute('data-mk-empty')).toBe(true);
  drawing.setText('hello\nworld'); expect(root.querySelector('svg')!.getAttribute('viewBox')).toContain('134');
  drawing.destroy();
});
test('destroy restores authored nodes, attributes and inline style without replacing their identity', () => {
  media.reduced = true; const root = host(); const child = document.createElement('em'); child.textContent = 'Original'; root.append(child); root.setAttribute('role', 'note'); root.setAttribute('aria-label', 'Existing'); root.style.color = 'red';
  const before = root.outerHTML; const drawing = createHandwritingText(root, { text: 'New' });
  drawing.destroy(); drawing.setText('Ignored'); expect(root.outerHTML).toBe(before); expect(root.firstChild).toBe(child);
});
test('React owns a single engine surface, reacts to text and clears the old imperative ref', () => {
  media.reduced = true; const first = createRef<HandwritingTextInstance>(); const second = createRef<HandwritingTextInstance>();
  const view = render(createElement(HandwritingText, { text: 'One', instanceRef: first, children: 'Injected', dangerouslySetInnerHTML: { __html: '<b>Injected</b>' } } as unknown as HandwritingTextProps));
  expect(view.container.textContent).not.toContain('Injected'); expect(first.current?.text).toBe('One');
  view.rerender(<HandwritingText text="Two" instanceRef={second} />); expect(first.current).toBeNull(); expect(second.current?.text).toBe('Two');
  expect(view.container.querySelectorAll('svg')).toHaveLength(1); view.unmount(); expect(second.current).toBeNull();
});
test('custom element text changes and disconnect release the live drawing', () => {
  media.reduced = true; defineHandwritingText(); const root = document.createElement('mk-handwriting-text') as MkHandwritingTextElement; root.textContent = 'Fallback'; root.setAttribute('text', 'Hello'); document.body.append(root);
  expect(root.instance?.text).toBe('Hello'); root.instance?.setText('Live'); root.setAttribute('duration', '1'); expect(root.instance?.text).toBe('Live');
  root.remove(); document.body.append(root); expect(root.instance?.text).toBe('Live');
  root.setAttribute('text', 'Again'); expect(root.instance?.text).toBe('Again'); root.remove(); expect(root.instance).toBeNull(); expect(root.textContent).toBe('Fallback');
});
