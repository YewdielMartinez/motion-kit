import { gsap, CustomEase, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { createMaskText } from '../mask-text/create-mask-text';
import { createCascade } from '../cascade/create-cascade';
import { createParallax } from '../parallax/create-parallax';
import { createContrast } from '../contrast/create-contrast';

export interface EditorialRevealOptions {
  trigger?: 'scroll' | 'load' | 'manual';
  /** Title and staged groups, seconds. Reference default 1.2. */
  duration?: number;
  stagger?: number;
  /** Title pieces' start offset, percent. Reference default 110. */
  y?: number;
  ease?: string;
  hoverDuration?: number;
  /** Duplicate label/arrow content moves by this many em. */
  buttonShift?: number;
  imageScale?: number;
  parallax?: boolean;
}
export interface EditorialRevealInstance extends Instance { play(): void; reset(): void; }
let nextScope = 0;

/** Editorial composition: masked headings, staged contact groups, restrained image/card motion and keyboard-equivalent buttons. */
export function createEditorialReveal(root: HTMLElement | null, options: EditorialRevealOptions = {}): EditorialRevealInstance {
  if (!root) return inert({ play() {}, reset() {} });
  registerMotion();
  const scope = createScope();
  const context = gsap.context(() => {}, root);
  const trigger = options.trigger ?? 'scroll';
  const duration = options.duration ?? 1.2;
  const stagger = options.stagger ?? .03;
  const hoverDuration = options.hoverDuration ?? .5;
  const ease = options.ease ?? 'mk-editorial-reference';
  CustomEase.create('mk-editorial-reference', 'M0,0 C0.6,0 0,1 1,1');
  // Helpers restore their own nodes; these snapshots also preserve caller inline styles/readiness.
  const preserve = (el: HTMLElement) => ['style', 'data-mk-ready', 'aria-label'].forEach(name => scope.attr(el, name, el.getAttribute(name)));
  preserve(root);
  root.querySelectorAll<HTMLElement>('[data-mk-editorial-title],[data-mk-editorial-group],[data-mk-cascade],[data-mk-editorial-image],[data-mk-parallax-target],[data-mk-editorial-header],[data-mk-editorial-card-image],[data-mk-editorial-button-content]').forEach(preserve);
  const titles = [...root.querySelectorAll<HTMLElement>('[data-mk-editorial-title]')].map(el => createMaskText(el, { by: 'lines', trigger, once: true, y: options.y ?? 110, duration, stagger, ease, delay: 0 }));
  const groups = [...root.querySelectorAll<HTMLElement>('[data-mk-editorial-group]')].map(el => createCascade(el, { trigger, duration, step: stagger, once: true }));
  const images = options.parallax === false ? [] : [...root.querySelectorAll<HTMLElement>('[data-mk-editorial-image]')].map(el => createParallax(el, { amount: .25 }));
  const header = root.querySelector<HTMLElement>('[data-mk-editorial-header]');
  const sections = [...root.querySelectorAll<HTMLElement>('[data-mk-tone]')];
  const scopeId = String(++nextScope);
  sections.forEach(el => scope.attr(el, 'data-mk-editorial-scope', scopeId));
  const contrast = header ? createContrast(header, { sections: `[data-mk-editorial-scope="${scopeId}"]` }) : null;
  scope.add(() => { titles.forEach(instance => instance.destroy()); groups.forEach(instance => instance.destroy()); images.forEach(instance => instance.destroy()); contrast?.destroy(); context.revert(); });
  root.querySelectorAll<HTMLElement>('[data-mk-editorial-button]').forEach(button => {
    const content = button.querySelector<HTMLElement>('[data-mk-editorial-button-content]');
    if (!content) return;
    let pointerInside = false;
    const render = () => {
      const active = pointerInside || button.contains(root.ownerDocument.activeElement);
      context.add(() => gsap.to(content, { x: active && !reduced() ? `${options.buttonShift ?? 2.25}em` : '0em', duration: reduced() ? 0 : hoverDuration, ease, overwrite: true }));
    };
    scope.on(button, 'pointerenter', () => { pointerInside = true; render(); });
    scope.on(button, 'pointerleave', () => { pointerInside = false; render(); });
    scope.on(button, 'focusin', render);
    scope.on(button, 'focusout', () => { scope.timeout(render, 0); });
  });
  const cursor = root.querySelector<HTMLElement>('[data-mk-editorial-cursor]');
  if (cursor) { preserve(cursor); scope.attr(cursor, 'aria-hidden', 'true'); scope.attr(cursor, 'hidden', ''); }
  root.querySelectorAll<HTMLElement>('[data-mk-editorial-card]').forEach(card => {
    const image = card.querySelector<HTMLElement>('[data-mk-editorial-card-image]');
    let pointerInside = false;
    const render = () => {
      const active = pointerInside || card.contains(root.ownerDocument.activeElement);
      scope.attr(card, 'data-mk-editorial-active', active ? '' : null);
      if (image) context.add(() => gsap.to(image, { scale: active && !reduced() ? options.imageScale ?? 1.04 : 1, duration: reduced() ? 0 : hoverDuration, ease, overwrite: true }));
    };
    scope.on(card, 'pointerenter', event => { pointerInside = true; render(); if (cursor && !reduced() && event.pointerType !== 'touch') scope.attr(cursor, 'hidden', null); });
    scope.on(card, 'pointerleave', () => { pointerInside = false; render(); if (cursor) scope.attr(cursor, 'hidden', ''); });
    scope.on(card, 'pointermove', event => {
      if (!cursor || reduced() || event.pointerType === 'touch') return;
      const rect = root.getBoundingClientRect();
      cursor.style.transform = `translate(${event.clientX - rect.left + 16}px, ${event.clientY - rect.top + 16}px)`;
    });
    scope.on(card, 'focusin', render);
    scope.on(card, 'focusout', () => { scope.timeout(render, 0); });
  });
  scope.attr(root, 'data-mk-ready', '');
  return {
    play() { if (!scope.disposed) { titles.forEach(instance => instance.play()); groups.forEach(instance => instance.play()); } },
    reset() { if (!scope.disposed) { titles.forEach(instance => instance.hide()); groups.forEach(instance => instance.reset()); } },
    destroy() { scope.dispose(); },
  };
}
