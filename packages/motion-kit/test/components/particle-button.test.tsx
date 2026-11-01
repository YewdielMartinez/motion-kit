import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { createElement, createRef } from 'react';
import { createParticleButton, type ParticleButtonInstance } from '../../src/components/particle-button/engine';
import { createMagnetizeButton } from '../../src/components/magnetize-button/engine';
import { createBadgeButton } from '../../src/components/badge-button/engine';
import { ParticleButton, type ParticleButtonProps } from '../../src/components/particle-button/react';
import { defineParticleButton, type MkParticleButtonElement } from '../../src/components/particle-button/element';
import { gsap } from '../../src/core/gsap';
import { media } from '../setup';
afterEach(() => { cleanup(); document.body.replaceChildren(); gsap.globalTimeline.getChildren().forEach((a) => a.kill()); media.reduced = false; });
function button() { const control = document.createElement('button'); control.textContent = 'Done'; document.body.append(control); return control; }
test('repeated actions keep one bounded burst and destroy removes particles and all tweens', () => {
  const root = button(); root.style.transform = 'rotate(2deg)'; const before = root.outerHTML; const action = vi.fn();
  const particles = createParticleButton(root, { count: 1000, onAction: action });
  for (let i = 0; i < 20; i++) root.click();
  expect(action).toHaveBeenCalledTimes(20); expect(root.querySelectorAll('[data-mk-burst]')).toHaveLength(1);
  expect(root.querySelector('[data-mk-burst]')!.children).toHaveLength(32);
  const targets = [root, ...root.querySelectorAll('*')]; particles.destroy();
  expect(root.outerHTML).toBe(before); expect(gsap.getTweensOf(targets)).toHaveLength(0);
});
test('defaults to a real non-submit button and honors disabled and reduced motion', () => {
  media.reduced = true; const root = button(); const form = document.createElement('form'); document.body.append(form); form.append(root); const submit = vi.fn((event: Event) => event.preventDefault()); form.addEventListener('submit', submit);
  const action = vi.fn(); const particles = createParticleButton(root, { onAction: action }); root.click(); expect(action).toHaveBeenCalledOnce(); expect(submit).not.toHaveBeenCalled(); expect(root.querySelector('[data-mk-burst]')).toBeNull();
  root.disabled = true; fireEvent.click(root); particles.burst(); expect(action).toHaveBeenCalledOnce(); particles.destroy();
});
test('a completed press preserves an authored transform before teardown', () => {
  const root = button(); root.style.transform = 'rotate(2deg)'; const particles = createParticleButton(root); root.click();
  gsap.globalTimeline.getChildren(false).forEach((a) => a.progress(1));
  expect(root.style.transform).toBe('rotate(2deg)'); particles.destroy();
});
test.each([['particle', createParticleButton], ['magnetize', createMagnetizeButton], ['badge', createBadgeButton]] as const)('%s prevents the default submit action of an aria-disabled authored submit button', (_name, factory) => {
  media.reduced = true; const form = document.createElement('form'); const control = document.createElement('button'); control.type = 'submit'; control.textContent = 'Submit'; control.setAttribute('aria-disabled', 'true'); form.append(control); document.body.append(form);
  const submit = vi.fn((event: Event) => event.preventDefault()); form.addEventListener('submit', submit); const instance = factory(control);
  const clicked = vi.fn(); form.addEventListener('click', (event) => clicked(event.defaultPrevented)); control.click();
  expect(clicked).toHaveBeenCalledWith(true); expect(submit).not.toHaveBeenCalled(); instance.destroy();
});
test('React filters engine-owned children at runtime, updates label and cleans swapped refs', () => {
  media.reduced = true; const first = createRef<ParticleButtonInstance>(); const next = createRef<ParticleButtonInstance>();
  const view = render(createElement(ParticleButton, { label: 'Celebrate', instanceRef: first, children: 'Injected', dangerouslySetInnerHTML: { __html: '<em>Injected</em>' } } as unknown as ParticleButtonProps));
  expect(view.getByRole('button').textContent).toBe('Celebrate');
  view.rerender(<ParticleButton label="Again" instanceRef={next} />); expect(first.current).toBeNull(); expect(next.current).not.toBeNull(); expect(view.getByRole('button').textContent).toBe('Again');
  view.unmount(); expect(next.current).toBeNull();
});
test('custom element creates and removes only its own native control', () => {
  media.reduced = true; defineParticleButton(); const root = document.createElement('mk-particle-button') as MkParticleButtonElement; root.setAttribute('label', 'Celebrate'); document.body.append(root);
  expect(root.querySelector('button')?.type).toBe('button'); root.querySelector('button')!.focus(); root.setAttribute('count', '12'); expect(document.activeElement).toBe(root.querySelector('button'));
  root.remove(); expect(root.querySelector('button')).toBeNull(); expect(root.instance).toBeNull();
});
