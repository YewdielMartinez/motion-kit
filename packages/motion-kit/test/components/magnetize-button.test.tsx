import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { createRef } from 'react';
import { createMagnetizeButton, type MagnetizeButtonInstance } from '../../src/components/magnetize-button/engine';
import { MagnetizeButton } from '../../src/components/magnetize-button/react';
import { defineMagnetizeButton, type MkMagnetizeButtonElement } from '../../src/components/magnetize-button/element';
import { gsap } from '../../src/core/gsap';
import { media } from '../setup';
afterEach(() => { cleanup(); document.body.replaceChildren(); gsap.globalTimeline.getChildren().forEach((a) => a.kill()); media.reduced = false; });
function button() { const root = document.createElement('button'); root.textContent = 'Collect'; document.body.append(root); return root; }
const finish = () => gsap.globalTimeline.getChildren(false).forEach((a) => a.progress(1));
const distance = (dot: Element) => Math.hypot(Number(gsap.getProperty(dot, 'x')), Number(gsap.getProperty(dot, 'y')));
test('hover attracts actual particles toward the perimeter; leaving releases them without an idle loop', () => {
  const root = button(); const magnet = createMagnetizeButton(root, { count: 12 }); const dot = root.querySelector('[data-mk-magnet-particles] i')!; const far = distance(dot);
  fireEvent.pointerEnter(root); finish(); expect(magnet.attracted).toBe(true); expect(distance(dot)).toBeLessThan(far);
  fireEvent.pointerLeave(root); finish(); expect(magnet.attracted).toBe(false); expect(distance(dot)).toBeCloseTo(far);
  const particles = [...root.querySelectorAll('i')]; expect(gsap.getTweensOf(particles, true)).toHaveLength(0); magnet.destroy();
});
test('keyboard focus attracts, blur releases, disabled/reduced controls suppress particles but retain actions', async () => {
  const root = button(); const action = vi.fn(); const magnet = createMagnetizeButton(root, { onAction: action }); root.focus(); expect(magnet.attracted).toBe(true); root.blur(); expect(magnet.attracted).toBe(false);
  root.disabled = true; await Promise.resolve(); expect(root.querySelector<HTMLElement>('[data-mk-magnet-particles]')!.hidden).toBe(true); fireEvent.click(root); expect(action).not.toHaveBeenCalled(); magnet.destroy();
  root.disabled = false; media.reduced = true; const quiet = createMagnetizeButton(root, { onAction: action }); quiet.attract(); expect(quiet.attracted).toBe(false); root.click(); expect(action).toHaveBeenCalledOnce(); quiet.destroy();
});
test('destroy restores authored nodes/styles and kills an interrupted attraction', () => {
  const root = button(); const child = document.createElement('b'); child.textContent = '→'; root.append(child); root.style.transform = 'rotate(1deg)'; const before = root.outerHTML;
  const magnet = createMagnetizeButton(root, { count: 1000 }); expect(root.querySelectorAll('i')).toHaveLength(24); magnet.attract(); root.click(); const particles = [...root.querySelectorAll('i')]; magnet.destroy();
  expect(root.outerHTML).toBe(before); expect(root.lastChild).toBe(child); expect(gsap.getTweensOf([root, ...particles])).toHaveLength(0);
});
test('React imperative ref changes clear the old ref; custom elements restore their children', () => {
  media.reduced = true; const first = createRef<MagnetizeButtonInstance>(); const second = createRef<MagnetizeButtonInstance>();
  const view = render(<MagnetizeButton label="Collect" instanceRef={first} />); view.rerender(<MagnetizeButton label="Connect" instanceRef={second} />); expect(first.current).toBeNull(); expect(second.current).not.toBeNull(); view.unmount(); expect(second.current).toBeNull();
  defineMagnetizeButton(); const root = document.createElement('mk-magnetize-button') as MkMagnetizeButtonElement; const authored = document.createElement('button'); authored.textContent = 'Original'; root.append(authored); document.body.append(root); root.remove(); expect(root.firstChild).toBe(authored); expect(root.querySelector('[data-mk-magnet-particles]')).toBeNull();
});
