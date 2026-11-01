import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { GLYPHS } from './glyphs';

export interface HandwritingTextOptions {
  text?: string;
  /** Duration of the complete pen drawing in seconds, default 2.4. */
  duration?: number;
  autoplay?: boolean;
  onComplete?: () => void;
}
export interface HandwritingTextInstance extends Instance {
  setText(text: string, animate?: boolean): void;
  replay(): void;
  readonly text: string;
}

const SVG = 'http://www.w3.org/2000/svg';
export function createHandwritingText(root: HTMLElement | null, options: HandwritingTextOptions = {}): HandwritingTextInstance {
  if (!root) return inert({ setText() {}, replay() {}, text: '' });
  registerMotion();
  const scope = createScope();
  let text = options.text ?? root.textContent ?? '';
  const authored = [...root.childNodes];
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.dataset.mkHandwritingDrawing = '';
  root.replaceChildren(svg);
  scope.add(() => { svg.remove(); root.append(...authored); });
  scope.attr(root, 'data-mk-handwriting', '');
  scope.attr(root, 'data-mk-ready', '');
  scope.attr(root, 'role', 'img');
  let strokes: SVGPathElement[] = [];
  let timeline: gsap.core.Timeline | null = null;
  const duration = Number.isFinite(options.duration) ? Math.max(0.1, Math.min(30, options.duration!)) : 2.4;
  const complete = () => {
    if (scope.disposed) return;
    options.onComplete?.();
    root.dispatchEvent(new CustomEvent('mk:complete', { bubbles: true }));
  };
  const replay = () => {
    if (scope.disposed) return;
    timeline?.kill();
    timeline = null;
    if (reduced() || !strokes.length) { gsap.set(strokes, { strokeDashoffset: 0 }); return; }
    gsap.set(strokes, { strokeDashoffset: 1 });
    timeline = gsap.timeline({ onComplete: complete });
    // Each pen lift is explicit: the paths draw sequentially, never by revealing typed characters.
    const step = duration / strokes.length;
    for (const stroke of strokes) timeline.to(stroke, { strokeDashoffset: 0, duration: step, ease: EASE.wipe });
  };
  const draw = () => {
    timeline?.kill();
    timeline = null;
    strokes = [];
    svg.replaceChildren();
    scope.attr(root, 'aria-label', text);
    scope.attr(root, 'data-mk-empty', text ? null : '');
    let x = 5;
    let y = 6;
    let width = 10;
    for (const char of text) {
      if (char === '\n') { width = Math.max(width, x + 5); x = 5; y += 64; continue; }
      if (/\s/u.test(char)) { x += 14; continue; }
      const normalized = char.normalize('NFD');
      const glyph = GLYPHS[normalized[0]!];
      if (glyph) {
        const paths = [...glyph.strokes];
        if (normalized.includes('\u0301')) paths.push('M16 14L23 7');
        if (normalized.includes('\u0303')) paths.push('M11 14Q16 8 20 13Q24 17 28 10');
        if (normalized.includes('\u0308')) paths.push('M12 12L12.3 12.3M23 12L23.3 12.3');
        for (const d of paths) {
          const path = document.createElementNS(SVG, 'path');
          path.setAttribute('d', d);
          path.setAttribute('transform', `translate(${x} ${y})`);
          path.setAttribute('pathLength', '1');
          path.setAttribute('stroke-dasharray', '1');
          path.setAttribute('stroke-dashoffset', '0');
          svg.append(path);
          strokes.push(path);
        }
        x += glyph.width;
      } else {
        // Unsupported symbols remain honest, readable SVG text; they are never claimed as pen strokes.
        const fallback = document.createElementNS(SVG, 'text');
        fallback.textContent = char;
        fallback.setAttribute('x', String(x));
        fallback.setAttribute('y', String(y + 42));
        fallback.setAttribute('data-mk-handwriting-fallback', '');
        svg.append(fallback);
        x += 34;
      }
    }
    svg.setAttribute('viewBox', `0 0 ${Math.max(width, x + 8)} ${y + 64}`);
    svg.setAttribute('preserveAspectRatio', 'xMinYMid meet');
  };
  draw();
  if (options.autoplay !== false) replay();
  scope.add(() => { timeline?.kill(); gsap.killTweensOf(strokes); });
  return {
    replay,
    setText(next, animate = true) { if (scope.disposed || next === text) return; text = String(next); draw(); if (animate) replay(); },
    get text() { return text; },
    destroy: () => scope.dispose(),
  };
}
