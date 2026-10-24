import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';

/*
 * Weight hover (DOVV Studio hero and "SAY HELLO"): every letter drops its
 * variable-font weight as the pointer gets close. Target = rest + (near − rest)
 * · smoothstep(1 − distance / radius); each frame moves 10 % of the way and the
 * loop stops once no letter moves more than half a unit. Mouse only, off with
 * reduced motion. Needs a font with the axis (default "wght").
 */

export interface WeightHoverOptions {
  /** Axis value far from the pointer. */
  rest?: number;
  /** Axis value right under the pointer. */
  near?: number;
  /** Reach of the effect, px. */
  radius?: number;
  /** Variable-font axis tag. */
  axis?: string;
  /** Share of the remaining distance covered per frame (0–1). */
  lerp?: number;
  /** React to touch and pen too (the reference reacts to the mouse only). */
  anyPointer?: boolean;
}

export interface WeightHoverInstance extends Instance {
  /** Point the effect at viewport coordinates (null releases it). */
  pointAt(point: { x: number; y: number } | null): void;
}

interface Letter { span: HTMLElement; value: number; x: number; y: number }

const FAR = -1e5;

export function createWeightHover(root: HTMLElement | null, options: WeightHoverOptions = {}): WeightHoverInstance {
  if (!root) return inert({ pointAt() {} });
  const scope = createScope();
  scope.attr(root, 'data-mk-ready', '');
  if (reduced()) return { pointAt() {}, destroy: () => scope.dispose() };

  const num = (value: number | undefined, fallback: number) => (Number.isFinite(value) ? value! : fallback);
  const rest = num(options.rest, 900);
  const near = num(options.near, 200);
  const radius = Math.max(1, num(options.radius, 400));
  const lerp = Math.min(1, Math.max(0.01, num(options.lerp, 0.1)));
  const axis = /^[A-Za-z]{4}$/.test(options.axis ?? '') ? options.axis! : 'wght';
  const setting = (value: number) => `"${axis}" ${value.toFixed(1)}`;

  // Visual letters are aria-hidden; one screen-reader copy keeps the text whole.
  const original = [...root.childNodes];
  const copy = document.createElement('span');
  copy.className = 'mk-sr-only';
  const spoken = root.cloneNode(true) as HTMLElement;
  spoken.querySelectorAll('br').forEach((br) => br.replaceWith(' '));
  copy.textContent = spoken.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const visual = document.createElement('span');
  visual.className = 'mk-weight-hover__visual';
  visual.setAttribute('aria-hidden', 'true');
  visual.append(...original.map((node) => node.cloneNode(true)));
  const letters: Letter[] = [];
  const walker = document.createTreeWalker(visual, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) texts.push(node as Text);
  for (const text of texts) {
    const fragment = document.createDocumentFragment();
    for (const char of text.data) {
      if (/\s/.test(char)) {
        fragment.append(char);
        continue;
      }
      const span = document.createElement('span');
      span.dataset.mkWeightChar = '';
      span.textContent = char;
      span.style.fontVariationSettings = setting(rest);
      fragment.append(span);
      letters.push({ span, value: rest, x: 0, y: 0 });
    }
    text.replaceWith(fragment);
  }
  root.replaceChildren(copy, visual);
  scope.add(() => root.replaceChildren(...original));

  // Letter centres relative to the root, re-measured when layout or fonts change.
  const measure = () => {
    const box = root.getBoundingClientRect();
    for (const letter of letters) {
      const r = letter.span.getBoundingClientRect();
      letter.x = r.left + r.width / 2 - box.left;
      letter.y = r.top + r.height / 2 - box.top;
    }
  };
  measure();
  if (typeof ResizeObserver === 'function') scope.observe(new ResizeObserver(measure)).observe(root);
  document.fonts?.ready.then(() => { if (!scope.disposed) measure(); });

  const pointer = { x: FAR, y: FAR };
  let frame = 0;
  const tick = () => {
    frame = 0;
    if (scope.disposed) return;
    const box = root.getBoundingClientRect();
    let moving = false;
    for (const letter of letters) {
      const distance = Math.hypot(pointer.x - (box.left + letter.x), pointer.y - (box.top + letter.y));
      const d = Math.max(0, 1 - distance / radius);
      const target = rest + (near - rest) * d * d * (3 - 2 * d);
      letter.value += (target - letter.value) * lerp;
      if (Math.abs(target - letter.value) > 0.5) moving = true;
      else letter.value = target;
      letter.span.style.fontVariationSettings = setting(letter.value);
    }
    if (moving) frame = requestAnimationFrame(tick);
  };
  const wake = () => { if (!frame && !scope.disposed) frame = requestAnimationFrame(tick); };
  scope.add(() => cancelAnimationFrame(frame));
  scope.on(window, 'pointermove', (event) => {
    const e = event as PointerEvent;
    if (!options.anyPointer && e.pointerType && e.pointerType !== 'mouse') return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    wake();
  }, { passive: true });
  scope.on(document, 'pointerleave', () => { pointer.x = pointer.y = FAR; wake(); });

  return {
    pointAt(point) {
      if (scope.disposed) return;
      pointer.x = point ? point.x : FAR;
      pointer.y = point ? point.y : FAR;
      wake();
    },
    destroy: () => scope.dispose(),
  };
}
