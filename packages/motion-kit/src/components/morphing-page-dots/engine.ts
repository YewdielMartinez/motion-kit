import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { press } from '../../motion/micro';

export interface MorphingPageDotsOptions {
  count?: number;
  value?: number;
  label?: string;
  /** Accessible page names; by default "Página 1 de 5". */
  labels?: string[];
  /** Optional ids of the real carousel slides controlled by each dot. */
  pageIds?: string[];
  disabled?: boolean;
  onChange?: (index: number) => void;
}
export interface MorphingPageDotsInstance extends Instance {
  setValue(index: number, notify?: boolean): void;
  readonly value: number;
}
export function createMorphingPageDots(root: HTMLElement | null, options: MorphingPageDotsOptions = {}): MorphingPageDotsInstance {
  if (!root) return inert({ setValue() {}, value: 0 });
  registerMotion();
  const scope = createScope();
  const count = Number.isFinite(options.count) ? Math.min(20, Math.max(1, Math.round(options.count!))) : 5;
  const normalize = (index: number) => Math.min(count - 1, Math.max(0, Math.round(index)));
  let value = normalize(Number.isFinite(options.value) ? options.value! : 0);
  const authored = [...root.childNodes];
  const rail = document.createElement('span'); rail.dataset.mkPageRail = '';
  const blob = document.createElement('i'); blob.dataset.mkPageBlob = ''; blob.setAttribute('aria-hidden', 'true'); rail.append(blob);
  const buttons: HTMLButtonElement[] = [];
  for (let i = 0; i < count; i++) {
    const button = document.createElement('button'); button.type = 'button'; button.dataset.mkPageDot = '';
    button.setAttribute('aria-label', options.labels?.[i] ?? `Página ${i + 1} de ${count}`);
    if (options.pageIds?.[i]) button.setAttribute('aria-controls', options.pageIds[i]!);
    button.disabled = Boolean(options.disabled);
    const dot = document.createElement('i'); dot.setAttribute('aria-hidden', 'true'); button.append(dot); rail.append(button); buttons.push(button);
  }
  root.replaceChildren(rail);
  scope.add(() => { rail.remove(); root.append(...authored); });
  scope.attr(root, 'role', 'group');
  scope.attr(root, 'aria-label', options.label ?? 'Páginas');
  scope.attr(root, 'data-mk-morphing-page-dots', '');
  scope.attr(root, 'data-mk-ready', '');
  let moving: gsap.core.Timeline | null = null;
  let pressing: gsap.core.Animation | null = null;
  const at = (index: number) => {
    const button = buttons[index]!;
    const size = button.offsetWidth || 44;
    return (button.offsetLeft || index * size) + size / 2 - 12;
  };
  const place = () => { moving?.kill(); moving = null; gsap.set(blob, { left: at(value), width: 24, scaleY: 1 }); };
  const paint = () => buttons.forEach((button, i) => { button.setAttribute('aria-current', i === value ? 'page' : 'false'); button.tabIndex = i === value ? 0 : -1; });
  const setValue = (index: number, notify = false) => {
    if (scope.disposed || !Number.isFinite(index)) return;
    const next = normalize(index);
    if (value === next) return;
    const start = at(value); const end = at(next);
    value = next;
    paint();
    moving?.kill();
    if (reduced()) place();
    else {
      // Stretch the leading edge, then let the tail catch up on the shared swatch curve.
      const current = Number(gsap.getProperty(blob, 'left')) || start;
      moving = gsap.timeline()
        .to(blob, { left: Math.min(current, end), width: Math.abs(end - current) + 24, scaleY: .68, duration: .18, ease: EASE.wipe })
        .to(blob, { left: end, width: 24, scaleY: 1, duration: .48, ease: EASE.swatch }, .13);
    }
    if (notify) { options.onChange?.(value); root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { value } })); }
  };
  buttons.forEach((button, i) => {
    scope.on(button, 'click', () => { if (button.disabled) return; pressing?.kill(); pressing = press(button); setValue(i, true); });
    scope.on(button, 'keydown', (event) => {
      if (button.disabled) return;
      const key = event.key;
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) return;
      event.preventDefault();
      const rtl = getComputedStyle(root).direction === 'rtl';
      let next = key === 'Home' ? 0 : key === 'End' ? count - 1 : (value + ((key === 'ArrowRight') !== rtl ? 1 : -1) + count) % count;
      setValue(next, true); buttons[next]!.focus();
    });
  });
  if (typeof ResizeObserver !== 'undefined') scope.observe(new ResizeObserver(place)).observe(rail);
  paint(); place();
  scope.add(() => { moving?.kill(); pressing?.kill(); });
  return { setValue, get value() { return value; }, destroy: () => scope.dispose() };
}
