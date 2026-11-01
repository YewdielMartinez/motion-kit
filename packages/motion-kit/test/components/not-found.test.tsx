import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { createElement, createRef } from 'react';
import { createNotFound, type NotFoundInstance } from '../../src/components/not-found/engine';
import { NotFound, type NotFoundProps } from '../../src/components/not-found/react';
import { defineNotFound, type MkNotFoundElement } from '../../src/components/not-found/element';
import { gsap } from '../../src/core/gsap';
import { media } from '../setup';
afterEach(() => { cleanup(); document.body.replaceChildren(); gsap.globalTimeline.getChildren().forEach((a) => a.kill()); vi.restoreAllMocks(); media.reduced = false; });
function host() { const root = document.createElement('div'); document.body.append(root); return root; }
test('home is a real link and back calls the host router when supplied', () => {
  media.reduced = true; const root = host(); const back = vi.fn(); const missing = createNotFound(root, { homeHref: '/library', onBack: back });
  expect(root.querySelector('a')!.getAttribute('href')).toBe('/library'); expect(root.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true'); root.querySelector('button')!.click(); expect(back).toHaveBeenCalledOnce(); missing.destroy();
});
test('default back uses browser history and is disabled when no previous entry exists', () => {
  media.reduced = true; const back = vi.spyOn(history, 'back').mockImplementation(() => {}); const length = vi.spyOn(history, 'length', 'get').mockReturnValue(2); const root = host(); const missing = createNotFound(root); root.querySelector('button')!.click(); expect(back).toHaveBeenCalledOnce(); missing.destroy();
  length.mockReturnValue(1); const firstPage = createNotFound(root); expect(root.querySelector('button')!.disabled).toBe(true); firstPage.destroy();
});
test('content is safe text, replay can interrupt entry and destroy restores authored nodes', () => {
  const root = host(); const child = document.createElement('em'); child.textContent = 'Original'; root.append(child); const before = root.outerHTML;
  const missing = createNotFound(root, { title: '<img src=x>', description: '<script>no</script>' }); expect(root.querySelector('img')).toBeNull(); expect(root.querySelector('h2')!.textContent).toBe('<img src=x>'); missing.replay(); missing.replay(); const generated = [...root.querySelectorAll('*')]; missing.destroy();
  expect(root.outerHTML).toBe(before); expect(root.firstChild).toBe(child); expect(gsap.getTweensOf(generated)).toHaveLength(0);
});
test('React filters runtime children, updates copy, clears swapped refs and custom elements disconnect', () => {
  media.reduced = true; const old = createRef<NotFoundInstance>(); const next = createRef<NotFoundInstance>();
  const view = render(createElement(NotFound, { instanceRef: old, children: 'Injected', dangerouslySetInnerHTML: { __html: '<b>Injected</b>' } } as unknown as NotFoundProps)); expect(view.container.textContent).not.toContain('Injected');
  view.rerender(<NotFound title="Perdida" instanceRef={next} />); expect(old.current).toBeNull(); expect(view.getByRole('heading').textContent).toBe('Perdida'); expect(next.current).not.toBeNull(); fireEvent.click(view.getByRole('button')); view.unmount(); expect(next.current).toBeNull();
  defineNotFound(); const element = document.createElement('mk-not-found') as MkNotFoundElement; document.body.append(element); expect(element.querySelector('a')).not.toBeNull(); element.remove(); expect(element.childNodes).toHaveLength(0); expect(element.instance).toBeNull();
});
