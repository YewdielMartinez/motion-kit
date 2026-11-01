import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';
import { press } from '../../motion/micro';

/*
 * Toolbar: a rail of tools where one is chosen, marked by a light blob under
 * its icon. Choosing another stretches the blob like slime: its leading edge
 * reaches the new tool first (.2 s) while it narrows, then the trailing edge
 * lets go and catches up on the swatch curve (.38,.49,0,1.5), so it wobbles
 * into place; choosing the same tool squeezes it. A label slides out beside
 * the tool under the pointer (or focus) and glides between tools. A toolbar
 * for the keyboard: arrows and Home/End move and choose (roving tabindex),
 * each tool says aria-pressed. Vertical by default, or horizontal.
 */

export interface ToolbarOptions {
  /** The chosen tool (its data-mk-tool, else its position); default: the first one. */
  value?: string;
  /** Default 'vertical'. */
  orientation?: 'vertical' | 'horizontal';
  /** The label beside the tool under the pointer or focus (default true). */
  tips?: boolean;
  onChange?: (value: string) => void;
}

export interface ToolbarInstance extends Instance {
  setValue(value: string, notify?: boolean): void;
  readonly value: string;
}

export function createToolbar(root: HTMLElement | null, options: ToolbarOptions = {}): ToolbarInstance {
  const tools = root ? [...root.querySelectorAll<HTMLButtonElement>('button')] : [];
  if (!root || !tools.length) {
    if (root) warnOnce('toolbar: needs at least one <button>');
    return inert({ setValue() {}, value: '' });
  }
  registerMotion();
  const scope = createScope();
  const vertical = options.orientation !== 'horizontal';
  const valueOf = (tool: HTMLElement) => tool.dataset.mkTool ?? String(tools.indexOf(tool as HTMLButtonElement));
  const labelOf = (tool: HTMLElement) => tool.getAttribute('aria-label') ?? tool.title ?? tool.textContent?.trim() ?? '';

  scope.attr(root, 'role', 'toolbar');
  scope.attr(root, 'aria-orientation', vertical ? 'vertical' : 'horizontal');
  scope.attr(root, 'data-mk-orientation', vertical ? 'vertical' : 'horizontal');
  for (const tool of tools) {
    scope.attr(tool, 'type', tool.getAttribute('type') ?? 'button');
    scope.attr(tool, 'aria-pressed', 'false');
    scope.attr(tool, 'tabindex', '-1');
    // A title would show the browser's own tooltip over ours.
    if (options.tips !== false && tool.title) {
      scope.attr(tool, 'aria-label', tool.getAttribute('aria-label') ?? tool.title);
      scope.attr(tool, 'title', null);
    }
  }

  const blob = document.createElement('span');
  blob.dataset.mkToolbarBlob = '';
  blob.setAttribute('aria-hidden', 'true');
  root.prepend(blob);
  const tip = document.createElement('span');
  tip.dataset.mkToolbarTip = '';
  tip.setAttribute('aria-hidden', 'true');
  tip.hidden = true;
  if (options.tips !== false) root.append(tip);
  scope.add(() => {
    gsap.killTweensOf([blob, tip]);
    blob.remove();
    tip.remove();
  });
  scope.attr(root, 'data-mk-ready', '');

  const find = (value: string | undefined) => tools.find((tool) => valueOf(tool) === value);
  let current = find(options.value) ?? tools.find((tool) => !tool.disabled) ?? tools[0]!;

  /** Where a tool sits inside the rail (offsets, so transforms on the rail do not count). */
  const box = (tool: HTMLElement) => ({ start: vertical ? tool.offsetTop : tool.offsetLeft, size: vertical ? tool.offsetHeight : tool.offsetWidth, cross: vertical ? tool.offsetLeft : tool.offsetTop, crossSize: vertical ? tool.offsetWidth : tool.offsetHeight });
  const along = vertical ? 'y' : 'x';
  const across = vertical ? 'x' : 'y';
  const length = vertical ? 'height' : 'width';
  const thickness = vertical ? 'width' : 'height';

  let timeline: gsap.core.Timeline | null = null;
  const place = () => {
    const at = box(current);
    timeline?.kill();
    gsap.set(blob, { [along]: at.start, [across]: at.cross, [length]: at.size, [thickness]: at.crossSize, scaleX: 1, scaleY: 1 });
  };

  /** The slime: the leading edge reaches the tool, then the trailing edge lets go and wobbles in. */
  const slide = (from: HTMLElement, to: HTMLElement) => {
    if (reduced() || from === to) return place();
    const a = box(from);
    const b = box(to);
    const forward = b.start > a.start;
    const reach = forward ? b.start + b.size - a.start : a.start + a.size - b.start;
    const squeeze = vertical ? { scaleX: 0.84 } : { scaleY: 0.84 };
    const relax = vertical ? { scaleX: 1 } : { scaleY: 1 };
    timeline?.kill();
    timeline = gsap.timeline();
    timeline.to(blob, { [along]: forward ? a.start : b.start, [length]: reach, ...squeeze, duration: 0.2, ease: 'power2.in' }, 0);
    timeline.to(blob, { [along]: b.start, [length]: b.size, duration: 0.42, ease: EASE.swatch }, 0.16);
    timeline.to(blob, { ...relax, duration: 0.5, ease: 'elastic.out(1, 0.45)' }, 0.18);
  };

  const squish = () => {
    if (reduced()) return;
    timeline?.kill();
    place();
    timeline = gsap.timeline();
    timeline.to(blob, { scaleX: 0.88, scaleY: 0.88, duration: 0.1, ease: 'power2.out' }).to(blob, { scaleX: 1, scaleY: 1, duration: 0.45, ease: 'elastic.out(1, 0.4)' });
  };

  const paint = () => {
    for (const tool of tools) {
      tool.setAttribute('aria-pressed', String(tool === current));
      tool.setAttribute('tabindex', tool === current ? '0' : '-1');
    }
  };

  // ── The label beside a tool ───────────────────────────────────────────────
  let tipFor: HTMLElement | null = null;
  let tipTimer: ReturnType<typeof setTimeout> | undefined;
  scope.add(() => clearTimeout(tipTimer));
  const showTip = (tool: HTMLElement, linger = 0) => {
    if (options.tips === false) return;
    clearTimeout(tipTimer);
    const text = labelOf(tool);
    if (!text) return hideTip();
    const at = box(tool);
    const appearing = tip.hidden;
    const changed = tipFor !== tool;
    tipFor = tool;
    tip.textContent = text;
    tip.hidden = false;
    const tipSize = vertical ? tip.offsetHeight : tip.offsetWidth;
    const spot = at.start + at.size / 2 - tipSize / 2;
    if (appearing || reduced()) {
      gsap.killTweensOf(tip);
      gsap.set(tip, { [along]: spot });
      if (!reduced()) gsap.fromTo(tip, { opacity: 0, [across]: -8, filter: 'blur(4px)', scale: 0.9 }, { opacity: 1, [across]: 0, filter: 'blur(0px)', scale: 1, duration: 0.28, ease: EASE.pop });
      else gsap.set(tip, { opacity: 1, [across]: 0, scale: 1, filter: 'none' });
    } else if (changed) {
      gsap.to(tip, { [along]: spot, opacity: 1, [across]: 0, scale: 1, filter: 'blur(0px)', duration: 0.32, ease: EASE.swatch, overwrite: 'auto' });
    }
    if (linger) tipTimer = setTimeout(hideTip, linger);
  };
  const hideTip = () => {
    clearTimeout(tipTimer);
    tipFor = null;
    if (tip.hidden) return;
    if (reduced()) {
      tip.hidden = true;
      return;
    }
    gsap.to(tip, { opacity: 0, [across]: -6, filter: 'blur(4px)', scale: 0.92, duration: 0.18, ease: 'power2.in', overwrite: 'auto', onComplete: () => {
      tip.hidden = true;
    } });
  };

  const choose = (tool: HTMLElement, notify: boolean) => {
    if ((tool as HTMLButtonElement).disabled) return;
    const previous = current;
    current = tool as HTMLButtonElement;
    paint();
    if (previous === current) squish();
    else slide(previous, current);
    if (previous === current || !notify) return;
    const value = valueOf(current);
    options.onChange?.(value);
    root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { value } }));
  };

  scope.on(root, 'click', (event) => {
    const tool = (event.target as Element).closest<HTMLButtonElement>('button');
    if (!tool || !tools.includes(tool)) return;
    press(tool);
    choose(tool, true);
    showTip(tool, 1200);
  });
  scope.on(root, 'pointerover', (event) => {
    const tool = (event.target as Element).closest<HTMLButtonElement>('button');
    if (tool && tools.includes(tool) && (event as PointerEvent).pointerType !== 'touch') showTip(tool);
  });
  scope.on(root, 'pointerleave', () => {
    tipTimer = setTimeout(hideTip, 120);
  });
  scope.on(root, 'focusin', (event) => {
    const tool = event.target as HTMLElement;
    if (tools.includes(tool as HTMLButtonElement) && tool.matches(':focus-visible')) showTip(tool);
  });
  scope.on(root, 'focusout', (event) => {
    if (!root.contains((event as FocusEvent).relatedTarget as Node)) hideTip();
  });
  scope.on(root, 'keydown', (event) => {
    const key = (event as KeyboardEvent).key;
    const enabled = tools.filter((tool) => !tool.disabled);
    const at = enabled.indexOf(document.activeElement as HTMLButtonElement);
    if (at < 0) return;
    const next =
      key === 'ArrowDown' || key === 'ArrowRight' ? enabled[(at + 1) % enabled.length]
      : key === 'ArrowUp' || key === 'ArrowLeft' ? enabled[(at - 1 + enabled.length) % enabled.length]
      : key === 'Home' ? enabled[0]
      : key === 'End' ? enabled[enabled.length - 1]
      : null;
    if (!next) return;
    event.preventDefault();
    choose(next, true);
    next.focus();
    showTip(next, 1200);
  });

  if (typeof ResizeObserver === 'function') scope.observe(new ResizeObserver(() => place())).observe(root);

  paint();
  place();

  return {
    setValue(value, notify = false) {
      const tool = find(value);
      if (tool) choose(tool, notify);
    },
    get value() {
      return valueOf(current);
    },
    destroy: () => scope.dispose(),
  };
}
