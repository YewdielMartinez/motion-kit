import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, getByRole, render } from '@testing-library/react';
import { createElement, createRef } from 'react';
import { createBadgeButton, type BadgeButtonInstance } from '../../src/components/badge-button/engine';
import { BadgeButton, type BadgeButtonProps } from '../../src/components/badge-button/react';
import { defineBadgeButton, type MkBadgeButtonElement } from '../../src/components/badge-button/element';
import { gsap } from '../../src/core/gsap';
import { media } from '../setup';
afterEach(() => { cleanup(); document.body.replaceChildren(); gsap.globalTimeline.getChildren().forEach((a) => a.kill()); media.reduced = false; });
function button() { const root = document.createElement('button'); root.textContent = 'Save'; document.body.append(root); return root; }
test('the first action reveals the badge, quantity updates are immediate and zero hides it', () => {
  media.reduced = true; const root = button(); const change = vi.fn(); const badge = createBadgeButton(root, { onChange: change }); const count = root.querySelector<HTMLElement>('[data-mk-badge-count]')!;
  expect(count.hidden).toBe(true); root.click(); expect(badge.count).toBe(1); expect(count.hidden).toBe(false); expect(change).toHaveBeenCalledExactlyOnceWith(1);
  badge.setCount(123); expect(count.textContent).toBe('99+'); expect(root.textContent).toContain('(123)'); badge.setCount(0); expect(count.hidden).toBe(true);
  root.disabled = true; fireEvent.click(root); expect(badge.count).toBe(0); badge.destroy();
});
test('interrupted rolling counts clean up and preserve the author’s original button', () => {
  const root = button(); const child = document.createElement('b'); child.textContent = '→'; root.append(child); root.style.color = 'red'; const before = root.outerHTML;
  const badge = createBadgeButton(root); root.click(); badge.setCount(9); badge.setCount(10); const owned = [...root.querySelectorAll('*')].filter((node) => node !== child); badge.destroy();
  expect(root.outerHTML).toBe(before); expect(root.lastChild).toBe(child); expect(gsap.getTweensOf([root, ...owned])).toHaveLength(0);
});
test('authored icon-button labels announce the exact quantity and restore on destroy', () => {
  media.reduced = true; const root = button(); root.textContent = ''; root.setAttribute('aria-label', 'Notifications'); root.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" />'; const before = root.outerHTML;
  const badge = createBadgeButton(root, { count: 3 }); expect(getByRole(document.body, 'button', { name: 'Notifications (3)' })).toBe(root);
  badge.setCount(123); expect(getByRole(document.body, 'button', { name: 'Notifications (123)' })).toBe(root); badge.destroy(); expect(root.outerHTML).toBe(before);
  const label = document.createElement('span'); label.id = 'badge-authored-label'; label.textContent = 'Alerts'; document.body.append(label); root.setAttribute('aria-labelledby', label.id);
  const linked = createBadgeButton(root, { count: 5 }); expect(getByRole(document.body, 'button', { name: 'Alerts (5)' })).toBe(root); linked.destroy(); expect(root.getAttribute('aria-labelledby')).toBe(label.id);
});
test('React controlled counts remain authoritative, uncontrolled counts survive presentation changes', () => {
  media.reduced = true; const instance = createRef<BadgeButtonInstance>(); const change = vi.fn(); const view = render(<BadgeButton label="Save" count={7} onChange={change} instanceRef={instance} />);
  fireEvent.click(view.getByRole('button')); expect(change).toHaveBeenCalledWith(8); expect(instance.current?.count).toBe(7);
  view.rerender(<BadgeButton label="Save" count={12} instanceRef={instance} />); expect(instance.current?.count).toBe(12); view.unmount();
  const own = render(<BadgeButton label="Save" defaultCount={3} instanceRef={instance} />); fireEvent.click(own.getByRole('button')); own.rerender(<BadgeButton label="Collect" instanceRef={instance} />); expect(instance.current?.count).toBe(4);
});
test('runtime children are filtered and ref swaps/custom-element disconnection release the old instance', () => {
  media.reduced = true; const old = createRef<BadgeButtonInstance>(); const next = createRef<BadgeButtonInstance>();
  const view = render(createElement(BadgeButton, { label: 'Save', instanceRef: old, children: 'Injected', dangerouslySetInnerHTML: { __html: '<b>Injected</b>' } } as unknown as BadgeButtonProps)); expect(view.container.textContent).not.toContain('Injected');
  view.rerender(<BadgeButton instanceRef={next} />); expect(old.current).toBeNull(); view.unmount(); expect(next.current).toBeNull();
  defineBadgeButton(); const element = document.createElement('mk-badge-button') as MkBadgeButtonElement; element.setAttribute('count', '4'); document.body.append(element); expect(element.instance?.count).toBe(4);
  element.querySelector('button')!.focus(); element.setAttribute('max', '9'); expect(document.activeElement).toBe(element.querySelector('button'));
  element.instance?.setCount(7); element.setAttribute('label', 'Collect'); expect(element.instance?.count).toBe(7); element.remove(); document.body.append(element); expect(element.instance?.count).toBe(7);
  element.setAttribute('count', '9'); expect(element.instance?.count).toBe(9); element.remove(); expect(element.instance).toBeNull(); expect(element.childNodes).toHaveLength(0);
});
