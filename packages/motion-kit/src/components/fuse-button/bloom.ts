import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { burst, collapse, press, rollDigits, shake } from '../../motion/micro';
import { createGoo } from '../blob-nav/goo';
import { iconSvg } from '../icons';
import { createScrollArea, type ScrollAreaInstance } from '../scroll-area/engine';
import type { FuseBloomAction, FuseBloomItem, FuseButtonInstance, FuseButtonOptions, FuseButtonState, FuseConfirmDetail } from './engine';
import { ICONS, VARS, finite, isPromise } from './shared';

/*
 * FuseButton, bloom mode: one pill the content is born from, as a liquid.
 * The shapes live in a goo layer (blob-nav/goo.ts): the panel, one blob per
 * item, the row of pills. Text and pictures float above it and stay sharp.
 * - Opening: the leading edge of the panel stretches out of the button, then
 *   its sides spread; each item leaves the button with a stagger and travels to
 *   its slot on a spring, carrying a drop of the panel's colour that condenses
 *   into its own pill as it lands. The bridge to the button snaps when the goo
 *   cools, so everything rests sharp. A round close button buds off the row.
 * - Closing runs the same springs back: the items are drawn in and the panel
 *   melts away. Everything is a spring with a target, so any move retargets
 *   from where the shapes are, with their speed.
 * - trigger 'hold' previews while pressed: release on the button confirms,
 *   sliding away arms the cancel, a quick tap stays open like a click.
 * - Confirming draws everything in and fuses the row into the result pill,
 *   the loading, success and error flow of the other modes.
 * The item layout is real CSS (grid), so the slots are measured, not computed;
 * 'stack' fans its tiles out in JS. At rest the pills paint themselves and the
 * item blobs hide, so a list that scrolls does not leave them behind.
 * Reduced motion: no goo and no travel; every state and function stays.
 */

const SVG_ATTRS = 'viewBox="0 0 24 24" aria-hidden="true" data-mk-fuse-icon';
const TOKEN = /\{(count|percent)\}/;
/** A press shorter than this is a tap: in hold mode it stays open like a click (ms). */
const TAP = 240;
const COLUMN = 200;
let sequence = 0;

const DEFAULTS = {
  primary: 'Confirmar',
  loading: 'Procesando',
  success: 'Hecho',
  error: 'No se pudo',
  empty: 'No queda nada',
  release: 'Suelta para cancelar',
  close: 'Cerrar',
  remove: 'Quitar {label}',
  removed: '{label} quitado. Quedan {count}.',
  selected: '{label} elegido',
};

type Mark = keyof typeof ICONS;
interface Content {
  text: string;
  sub?: string;
  mark?: Mark;
  glyph?: string;
}
interface Span {
  l: number;
  r: number;
}
interface Rect extends Span {
  t: number;
  b: number;
}
interface Feel {
  k: number;
  c: number;
}
interface Spring extends Feel {
  x: number;
  v: number;
  to: number;
  /** A target that starts at `at` (the stagger): nothing is scheduled outside the ticker. */
  next: number | null;
  at: number;
}
interface Item {
  data: FuseBloomItem;
  li: HTMLLIElement;
  body: HTMLElement;
  blob: HTMLElement;
  /** Slot in the root's coordinates, its size and rotation. */
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  /** Where it leaves the button (centre). */
  ox: number;
  oy: number;
  /** 0 inside the button, 1 in its slot. */
  p: Spring;
  /** What is left of a move to another slot. */
  dx: Spring;
  dy: Spring;
  r: Spring;
  /** stack: raised under the pointer or the focus. */
  lift: Spring;
  /** Scrolled out of view: no blob, no travel. */
  off: boolean;
  arrived: boolean;
}
interface Secondary {
  action: FuseBloomAction;
  button: HTMLButtonElement;
  blob: HTMLElement;
  span: Span;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, value: number) => {
  const t = clamp((value - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const spring = (x = 0): Spring => ({ x, v: 0, to: x, k: 170, c: 26, next: null, at: 0 });
const feel = (seconds: number, ratio: number): Feel => {
  const w = 9 / seconds;
  return { k: w * w, c: 2 * ratio * w };
};
/** A form per count: "uno|varios" or "ninguno|uno|varios". */
const pick = (template: string, n: number) => {
  const forms = template.split('|');
  const form = forms.length > 2 ? (n === 0 ? forms[0] : n === 1 ? forms[1] : forms[2]) : forms.length === 2 ? (n === 1 ? forms[0] : forms[1]) : forms[0];
  return (form ?? '').trim();
};
const finish = (s: Spring) => {
  s.x = s.next ?? s.to;
  s.to = s.x;
  s.v = 0;
  s.next = null;
};
const glyph = (icon: string) => {
  const holder = document.createElement('span');
  holder.setAttribute('aria-hidden', 'true');
  if (icon.trim().startsWith('<svg')) {
    holder.dataset.mkFuseGlyph = '';
    holder.innerHTML = icon;
  } else {
    holder.className = 'mk-icon';
    holder.textContent = icon;
  }
  return holder;
};

export function createBloomButton(root: HTMLElement, options: FuseButtonOptions): FuseButtonInstance {
  registerMotion();
  const scope = createScope();
  const T = Math.max(0.2, finite(options.duration, 650) / 1000);
  const resetAfter = Math.max(0, finite(options.resetAfter, 1800));
  const layoutName = options.layout === 'grid' || options.layout === 'stack' ? options.layout : 'list';
  const stack = layoutName === 'stack';
  const hold = options.trigger === 'hold';
  const selectable = options.selectable === true;
  const closeOnSelect = options.closeOnSelect !== false;

  const F_PANEL = feel(T * 1.25, 0.74);
  const F_LEAD = feel(T * 1.05, 0.68);
  const F_ITEM = feel(T, 0.58);
  const F_ROW = feel(T * 0.9, 0.62);
  const F_MOVE = feel(T * 0.85, 0.72);
  const F_CLOSE = feel(T * 0.72, 1);
  const F_FILL = feel(T * 1.2, 1);

  // A button already in the markup (a no-JS fallback) names the primary and steps aside until destroy().
  const fallback = [...root.querySelectorAll<HTMLButtonElement>('button:not([data-mk-fuse-part])')];
  const given: Record<string, string> = {};
  fallback.forEach((button, i) => {
    const key = button.dataset.mkFuse ?? (i === fallback.length - 1 ? 'primary' : undefined);
    const text = button.textContent?.trim();
    if (key && text) given[key] = text;
  });
  const labels = { ...DEFAULTS, ...given, ...options.labels };
  const original = [...root.childNodes];
  for (const node of original) node.remove();
  scope.add(() => root.replaceChildren(...original));
  scope.add(() => {
    if (root.getAttribute('style') === '') root.removeAttribute('style');
  });

  const setStyle = (name: string, value: string) => {
    const before = root.style.getPropertyValue(name);
    root.style.setProperty(name, value);
    scope.add(() => {
      if (before) root.style.setProperty(name, before);
      else root.style.removeProperty(name);
    });
  };
  for (const [key, name] of Object.entries(VARS) as Array<[keyof typeof VARS, string]>) {
    const value = options[key];
    if (typeof value === 'string' && value.trim()) setStyle(name, value.trim());
  }
  if (Number.isFinite(options.gap)) setStyle('--mk-fuse-gap', `${options.gap}px`);
  if (Number.isFinite(options.height)) setStyle('--mk-fuse-height', `${options.height}px`);
  setStyle('width', '0px');
  if (!root.hasAttribute('role') && (root.hasAttribute('aria-label') || root.hasAttribute('aria-labelledby'))) scope.attr(root, 'role', 'group');
  scope.attr(root, 'data-mk-mode', 'bloom');
  scope.attr(root, 'data-mk-tone', options.tone === 'danger' ? 'danger' : 'neutral');
  scope.attr(root, 'data-mk-layout', layoutName);
  scope.attr(root, 'data-mk-trigger', hold ? 'hold' : 'click');
  if (labels.sublabel) scope.attr(root, 'data-mk-sub', '');

  // ── Parts ──────────────────────────────────────────────────────────────────
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, data: string, value = '') => {
    const element = document.createElement(tag);
    element.setAttribute(`data-mk-fuse-${data}`, value);
    return element;
  };
  const layer = make('span', 'layer');
  layer.setAttribute('aria-hidden', 'true');
  const blobPanel = make('span', 'blob', 'panel');
  const blobClose = make('span', 'blob', 'close');
  const blobMain = make('span', 'blob', 'main');
  layer.append(blobPanel, blobClose);

  const secondary: Secondary[] = (options.secondary ?? []).map((action, i) => {
    const blob = make('span', 'blob', `s${i}`);
    blob.dataset.mkRole = 'surface';
    layer.append(blob);
    const button = make('button', 'part', `s${i}`);
    button.type = 'button';
    button.dataset.mkRole = 'surface';
    return { action, button, blob, span: { l: 0, r: 0 } };
  });
  layer.append(blobMain);

  const mainButton = make('button', 'part', 'main');
  mainButton.type = 'button';
  const fillBar = make('span', 'fill');
  const fillTrack = make('span', 'track');
  fillTrack.setAttribute('aria-hidden', 'true');
  fillTrack.append(fillBar);
  const mainContent = make('span', 'content');
  mainButton.append(fillTrack, mainContent);

  const closeButton = options.closeButton === false ? null : make('button', 'part', 'close');
  if (closeButton) {
    closeButton.type = 'button';
    closeButton.tabIndex = -1;
    closeButton.setAttribute('aria-hidden', 'true');
    closeButton.toggleAttribute('data-mk-away', true);
    closeButton.setAttribute('aria-label', labels.close);
    closeButton.innerHTML = iconSvg('close', 20);
  }

  const panel = make('div', 'panel');
  panel.id = `mk-fuse-bloom-${++sequence}`;
  panel.setAttribute('role', 'group');
  panel.setAttribute('inert', '');
  const header = make('p', 'header');
  const frame = make('div', 'frame');
  const list = make('ul', 'items');
  list.setAttribute('role', 'list');
  frame.append(list);
  const emptyNote = make('p', 'empty');
  emptyNote.hidden = true;
  emptyNote.textContent = labels.empty;
  if (labels.header) {
    header.dataset.mkFuseTemplate = labels.header;
    panel.append(header);
  }
  panel.append(frame, emptyNote);

  const status = make('span', 'status');
  status.className = 'mk-sr-only';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  const measure = make('span', 'measure');
  measure.setAttribute('aria-hidden', 'true');
  root.append(layer, ...(closeButton ? [closeButton] : []), ...secondary.map((part) => part.button), mainButton, panel, measure, status);
  mainButton.setAttribute('aria-expanded', 'false');
  mainButton.setAttribute('aria-controls', panel.id);
  const goo = createGoo(root, layer, { strength: Math.max(0, finite(options.gooStrength, 10)), margin: 56, crisp: true });

  // ── Animation bookkeeping ──────────────────────────────────────────────────
  const timers = new Set<gsap.core.Tween>();
  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };
  const later = (seconds: number, fn: () => void) => {
    const call = gsap.delayedCall(seconds, () => {
      timers.delete(call);
      fn();
    });
    timers.add(call);
    return call;
  };
  const waiting = new Set<() => void>();
  const pause = (seconds: number) =>
    new Promise<void>((resolve) => {
      waiting.add(resolve);
      later(seconds, () => {
        waiting.delete(resolve);
        resolve();
      });
    });
  const clearTimers = () => {
    for (const call of timers) call.kill();
    timers.clear();
    for (const resolve of waiting) resolve();
    waiting.clear();
  };

  // ── Text with a count ──────────────────────────────────────────────────────
  let items: Item[] = [];
  let count = 0;
  let percent = 0;
  const weight = (data: FuseBloomItem) => Math.max(0, finite(data.count, 1));
  const plain = (template: string, label = '') =>
    pick(template, count)
      .replace(/\{count\}/g, String(count))
      .replace(/\{percent\}/g, String(percent))
      .replace(/\{label\}/g, label);
  /** Write a text element from its template; `roll` animates the number that changed. */
  const write = (element: HTMLElement, roll: 0 | 1 | -1 = 0) => {
    const probe = measure.contains(element);
    const text = pick(element.dataset.mkFuseTemplate ?? '', count);
    const match = TOKEN.exec(text);
    if (!match) {
      element.textContent = text;
      return;
    }
    const value = match[1] === 'percent' ? String(probe ? 100 : percent) : String(count);
    let number = element.querySelector<HTMLElement>('[data-mk-fuse-number]');
    if (!number) {
      element.textContent = '';
      number = document.createElement('span');
      number.dataset.mkFuseNumber = '';
      element.append(document.createElement('span'), number, document.createElement('span'));
    }
    (number.previousElementSibling as HTMLElement).textContent = text.slice(0, match.index);
    (number.nextElementSibling as HTMLElement).textContent = text.slice(match.index + match[0].length);
    if (roll && !probe) keep(rollDigits(number, value, roll, 0.34));
    else {
      rollDigits(number, value, 1, 0)?.progress(1).kill();
      number.textContent = value;
    }
  };
  const fill = (holder: HTMLElement, content: Content) => {
    holder.replaceChildren();
    if (content.mark) {
      const wrap = document.createElement('span');
      wrap.innerHTML = `<svg ${SVG_ATTRS}>${ICONS[content.mark]}</svg>`;
      holder.append(wrap.firstElementChild!);
    } else if (content.glyph) holder.append(glyph(content.glyph));
    const lines = document.createElement('span');
    lines.dataset.mkFuseLines = '';
    const text = document.createElement('span');
    text.dataset.mkFuseText = '';
    text.dataset.mkFuseTemplate = content.text;
    lines.append(text);
    if (content.sub) {
      const sub = document.createElement('span');
      sub.dataset.mkFuseSub = '';
      sub.dataset.mkFuseTemplate = content.sub;
      lines.append(sub);
    }
    holder.append(lines);
    for (const line of lines.children) write(line as HTMLElement);
  };

  const contents: Record<string, Content> = {
    idle: { text: labels.primary, sub: labels.sublabel, glyph: options.icon },
    open: { text: labels.confirm ?? labels.primary, sub: labels.sublabel, glyph: options.icon },
    release: { text: labels.release },
    loading: { text: labels.loading, mark: 'spinner' },
    success: { text: labels.success, mark: 'check' },
    error: { text: labels.error, mark: 'cross' },
  };

  // Probes: every width the row needs, measured by the browser (and watched: fonts, theme vars).
  const probes: Record<string, HTMLElement> = {};
  const probe = (key: string) => {
    const element = make('span', 'probe', key);
    measure.append(element);
    probes[key] = element;
    return element;
  };
  for (const [key, content] of Object.entries(contents)) fill(probe(key), content);
  secondary.forEach((part, i) => {
    const content: Content = { text: part.action.label, glyph: part.action.icon };
    fill(probe(`s${i}`), content);
    fill(part.button.appendChild(make('span', 'content')), content);
    part.button.setAttribute('aria-label', part.action.label);
  });
  const heightProbe = make('span', 'probe', 'height');
  const gapProbe = make('span', 'probe', 'gap');
  measure.append(heightProbe, gapProbe);

  // ── Geometry ───────────────────────────────────────────────────────────────
  let H = 44;
  let W = 0;
  let align: 'start' | 'center' | 'end' = 'end';
  const zero = (): Span => ({ l: 0, r: 0 });
  const row = { main: zero(), close: zero(), result: zero(), span: zero(), hide: 0 };
  /** Origin of the goo layer in the root's coordinates (it grows to hold the panel). */
  let ox = 0;
  let oy = 0;
  /** Where the panel rests, and on which side. */
  const target: Rect = { l: 0, r: 0, t: 0, b: 0 };
  let side: 'top' | 'bottom' = 'top';
  let columns = 1;
  let area: ScrollAreaInstance | null = null;
  let scrolling = false;

  const P = { l: spring(), t: spring(), r: spring(), b: spring() };
  const M = { l: spring(), r: spring() };
  /** The main pill's squash (an impulse), the close button's bud, the progress fill, the header's move. */
  const squash = spring();
  const bud = spring();
  const progressFill = spring();
  const headerMove = spring();
  const fixed: Array<[Spring, number]> = [[P.l, 1], [P.t, 1], [P.r, 1], [P.b, 1], [M.l, 1], [M.r, 1], [squash, 40], [bud, 40], [progressFill, 200], [headerMove, 1]];

  const measureRow = () => {
    H = heightProbe.offsetHeight || 44;
    const gap = gapProbe.offsetWidth || 0;
    const width = (key: string) => Math.max(H, Math.ceil(probes[key]!.offsetWidth));
    const mainW = Math.max(width('idle'), width('open'), hold ? width('release') : 0);
    const closeW = closeButton ? H + gap : 0;
    const total = (widths: number[]) => widths.reduce((sum, w) => sum + w + gap, 0);
    const wide = secondary.map((_, i) => width(`s${i}`));
    // A row wider than its parent keeps the icons of the secondary buttons.
    const room = root.parentElement?.clientWidth ?? 0;
    const compact = room > 0 && total(wide) + mainW + closeW > room && secondary.some((part) => part.action.icon);
    scope.attr(root, 'data-mk-compact', compact ? '' : null);
    const secW = wide.map((w, i) => (compact && secondary[i]!.action.icon ? H : w));
    const rowW = total(secW) + mainW;
    const resultW = Math.max(rowW, width('loading'), width('success'), width('error'));
    const rtl = getComputedStyle(root).direction === 'rtl';
    const wanted = options.align ?? 'end';
    align = rtl ? (wanted === 'start' ? 'end' : wanted === 'end' ? 'start' : wanted) : wanted;
    W = Math.max(rowW + closeW * (align === 'center' ? 2 : 1), resultW);
    const start = align === 'end' ? W - rowW : align === 'start' ? 0 : (W - rowW) / 2;
    const span = (l: number, w: number): Span => ({ l, r: l + w });
    // The row reads from the outside in; RTL flips the order.
    let x = start;
    const ordered = rtl ? [...secondary].reverse() : secondary;
    if (rtl) {
      row.main = span(x, mainW);
      x += mainW + gap;
    }
    for (const part of ordered) {
      const w = secW[secondary.indexOf(part)]!;
      part.span = span(x, w);
      x += w + gap;
    }
    if (!rtl) row.main = span(x, mainW);
    row.result = span(align === 'end' ? W - resultW : align === 'start' ? 0 : (W - resultW) / 2, resultW);
    const first = start;
    const last = start + rowW;
    row.close = align === 'start' ? span(last + gap, H) : span(first - gap - H, H);
    // The close button hides under the pill it buds from.
    row.hide = align === 'start' ? last - H / 2 : first + H / 2;
    row.span = closeButton ? { l: Math.min(first, row.close.l), r: Math.max(last, row.close.r) } : { l: first, r: last };
    root.style.setProperty('width', `${W}px`);
    for (const part of secondary) {
      part.button.style.left = `${part.span.l}px`;
      part.button.style.width = `${part.span.r - part.span.l}px`;
    }
    if (closeButton) closeButton.style.left = `${row.close.l}px`;
  };

  /** The room inside every clipping ancestor (the document card has `overflow: hidden`). */
  const bounds = () => {
    let left = 0;
    let top = 0;
    let right = innerWidth;
    let bottom = innerHeight;
    for (let node = root.parentElement; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
      const style = getComputedStyle(node);
      // The longhands, or the shorthand where they are not expanded (jsdom).
      const [shortX, shortY = shortX] = (style.overflow || 'visible').trim().split(/\s+/);
      const clipX = (style.overflowX && style.overflowX !== 'visible' ? style.overflowX : shortX) !== 'visible';
      const clipY = (style.overflowY && style.overflowY !== 'visible' ? style.overflowY : shortY) !== 'visible';
      if (!clipX && !clipY) continue;
      const box = node.getBoundingClientRect();
      if (!box.width && !box.height) continue;
      if (clipX) {
        left = Math.max(left, box.left);
        right = Math.min(right, box.right);
      }
      if (clipY) {
        top = Math.max(top, box.top);
        bottom = Math.min(bottom, box.bottom);
      }
    }
    return { left, top, right, bottom };
  };

  const setScroll = (on: boolean) => {
    scrolling = on;
    panel.toggleAttribute('data-mk-scroll', on);
    if (on && !area) {
      frame.classList.add('mk-scroll-area');
      area = createScrollArea(frame, { viewport: list, axis: 'y', focusable: false, decorative: true });
    } else if (!on && area) {
      area.destroy();
      area = null;
      frame.classList.remove('mk-scroll-area');
    }
    area?.refresh();
  };
  scope.add(() => area?.destroy());

  /** stack: spread the tiles over the width the panel has. */
  const fan = () => {
    const first = items[0];
    if (!first) {
      list.style.height = '0px';
      return;
    }
    const inner = frame.clientWidth;
    const n = items.length;
    const pw = first.li.offsetWidth;
    const ph = first.li.offsetHeight;
    const step = n > 1 ? Math.min(pw * 0.66, (inner - pw) / (n - 1)) : 0;
    const turn = Math.min(7, 22 / Math.max(1, n - 1));
    const middle = (n - 1) / 2;
    // The outer tiles drop along an arc: the deepest one sets the height.
    list.style.height = `${ph + 18 + middle * middle * 3}px`;
    items.forEach((item, i) => {
      const c = i - middle;
      item.rot = c * turn;
      item.li.style.left = `${inner / 2 + c * step - pw / 2}px`;
      item.li.style.top = `${8 + c * c * 3}px`;
      item.li.style.zIndex = String(i + 1);
    });
  };

  /** Read each slot from the layout, and where it leaves the button. */
  const readSlots = () => {
    const top = target.t + frame.offsetTop + list.offsetTop;
    const view = list.clientHeight;
    for (const item of items) {
      item.w = item.li.offsetWidth;
      item.h = item.li.offsetHeight;
      item.x = target.l + frame.offsetLeft + list.offsetLeft + item.li.offsetLeft;
      item.y = top + item.li.offsetTop - list.scrollTop;
      item.off = scrolling && (item.li.offsetTop + item.h - list.scrollTop < 0 || item.li.offsetTop - list.scrollTop > view);
      item.blob.hidden = item.off;
      const half = Math.max(0, (M.r.to - M.l.to) / 2 - H / 2);
      const middle = (M.l.to + M.r.to) / 2;
      item.ox = clamp(item.x + item.w / 2, middle - half, middle + half);
      item.oy = H / 2;
    }
  };

  /** Size and place the panel; `keep` holds the side (a reflow must not flip it). */
  const place = (keepSide = false) => {
    const room = bounds();
    const rect = root.getBoundingClientRect();
    const edge = 8;
    const lift = 8;
    const space = Math.max(0, room.right - room.left - edge * 2);
    const up = rect.top - room.top - edge - lift;
    const down = room.bottom - rect.bottom - edge - lift;
    setScroll(false);
    list.style.maxHeight = '';
    const rowWide = row.span.r - row.span.l;
    const style = getComputedStyle(panel);
    const pad = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
    const gapX = parseFloat(getComputedStyle(list).columnGap) || 8;
    let width = 0;
    let height = 0;
    const measureAt = (cols: number, wide: number, dense: boolean) => {
      columns = cols;
      width = wide;
      panel.style.width = `${wide}px`;
      panel.style.setProperty('--mk-fuse-columns', String(cols));
      panel.toggleAttribute('data-mk-dense', dense);
      if (stack) fan();
      height = panel.offsetHeight;
    };
    const limit = (wide: number) => (space > 0 ? Math.min(space, wide) : wide);
    if (stack) {
      const n = Math.max(1, items.length);
      const pw = items[0]?.li.offsetWidth ?? 0;
      measureAt(1, limit(Math.max(rowWide, pw * (1 + 0.66 * (n - 1)) + pad + 16)), false);
    } else {
      const widthFor = (cols: number) => Math.max(rowWide, cols * COLUMN + (cols - 1) * gapX + pad);
      const fitting = Math.max(1, space > 0 ? Math.floor((space - pad + gapX) / (COLUMN + gapX)) : 3);
      const most = Math.max(up, down);
      const wanted = Math.max(1, Math.round(finite(options.columns, layoutName === 'grid' ? 2 : 1)));
      let cols = Math.min(wanted, fitting);
      measureAt(cols, limit(widthFor(cols)), false);
      // A list that does not fit takes more columns, and then tightens.
      if (options.columns === undefined) {
        while (height > most && cols < Math.min(fitting, 3)) {
          cols += 1;
          measureAt(cols, limit(widthFor(cols)), false);
        }
      }
      if (height > most) measureAt(cols, width, true);
    }
    if (!keepSide) {
      const prefer = options.side === 'bottom' ? 'bottom' : 'top';
      const here = prefer === 'top' ? up : down;
      const there = prefer === 'top' ? down : up;
      side = here >= height || here >= there ? prefer : prefer === 'top' ? 'bottom' : 'top';
    }
    scope.attr(root, 'data-mk-side', side);
    // Neither side holds it: the list scrolls inside the side that has more.
    const available = side === 'top' ? up : down;
    if (height > available && available > 0) {
      const chrome = height - list.offsetHeight;
      list.style.maxHeight = `${Math.max(88, available - chrome)}px`;
      setScroll(true);
      height = panel.offsetHeight;
    }
    const wantedLeft = align === 'end' ? row.span.r - width : align === 'start' ? row.span.l : (row.span.l + row.span.r - width) / 2;
    const minLeft = room.left - rect.left + edge;
    const maxLeft = room.right - rect.left - edge - width;
    const left = clamp(wantedLeft, minLeft, Math.max(minLeft, maxLeft));
    const top = side === 'top' ? -lift - height : H + lift;
    Object.assign(target, { l: left, r: left + width, t: top, b: top + height });
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
    // The layer holds the row and the panel, so the filter's region is as small as it can be.
    ox = Math.min(0, left);
    oy = Math.min(0, top);
    Object.assign(layer.style, { left: `${ox}px`, top: `${oy}px`, width: `${Math.max(W, left + width) - ox}px`, height: `${Math.max(H, top + height) - oy}px` });
    readSlots();
  };

  const homeBox = (): Rect => ({ l: M.l.to + H * 0.3, r: M.r.to - H * 0.3, t: H * 0.2, b: H * 0.8 });

  // ── Paint ──────────────────────────────────────────────────────────────────
  const shape = (element: HTMLElement, l: number, t: number, r: number, b: number) => {
    element.style.translate = `${(l - ox).toFixed(2)}px ${(t - oy).toFixed(2)}px`;
    element.style.width = `${Math.max(0, r - l).toFixed(2)}px`;
    element.style.height = `${Math.max(0, b - t).toFixed(2)}px`;
  };
  const paintItem = (item: Item, index: number) => {
    const p = item.p.x;
    const q = clamp(p, 0, 1);
    const sx = item.x + item.w / 2;
    const sy = item.y + item.h / 2;
    // It rises out of the button first and spreads after, like the liquid around it.
    const across = p <= 0 ? 0 : p >= 1 ? p : Math.pow(p, 1.7);
    let cx = lerp(item.ox, sx, across) + item.dx.x;
    let cy = lerp(item.oy, sy, p) + item.dy.x;
    let turn = item.r.x * q;
    let scale = 0.86 + 0.14 * q;
    if (stack) {
      const raised = item.lift.x;
      turn *= 1 - raised;
      cy -= 12 * raised;
      scale += 0.05 * raised;
      // The hand opens around the raised tile.
      items.forEach((other, j) => {
        if (other !== item) cx += (Math.sign(index - j) * other.lift.x * 22) / Math.abs(index - j);
      });
    }
    if (!item.off) {
      // Going back in, the drop shrinks into the button (less of the panel's colour mixes into the pill).
      const seed = H * 0.62 * (state === 'open' ? 1 : Math.sqrt(q));
      const w = lerp(seed, item.w, q * q);
      const h = lerp(seed, item.h, q);
      shape(item.blob, cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2);
      item.blob.style.rotate = stack ? `${turn.toFixed(2)}deg` : '';
      const arrived = q > 0.82;
      if (arrived !== item.arrived) {
        item.arrived = arrived;
        item.blob.toggleAttribute('data-mk-arrived', arrived);
      }
    }
    item.li.style.translate = `${(cx - sx).toFixed(2)}px ${(cy - sy).toFixed(2)}px`;
    item.li.style.rotate = stack ? `${turn.toFixed(2)}deg` : '';
    item.li.style.scale = scale === 1 ? '' : scale.toFixed(3);
    item.li.style.opacity = item.off ? '' : smooth(0.56, 0.96, p).toFixed(3);
  };
  const paint = () => {
    shape(blobMain, M.l.x, 0, M.r.x, H);
    blobMain.style.transform = squash.x ? `scale(${(1 + squash.x * 0.05).toFixed(3)}, ${(1 - squash.x * 0.09).toFixed(3)})` : '';
    mainButton.style.left = `${M.l.x.toFixed(2)}px`;
    mainButton.style.width = `${Math.max(0, M.r.x - M.l.x).toFixed(2)}px`;
    for (const part of secondary) shape(part.blob, part.span.l, 0, part.span.r, H);
    if (closeButton) {
      const c = bud.x;
      const slot = (row.close.l + row.close.r) / 2;
      const cx = lerp(row.hide, slot, c);
      const size = lerp(H * 0.56, H, clamp(c, 0, 1));
      shape(blobClose, cx - size / 2, H / 2 - size / 2, cx + size / 2, H / 2 + size / 2);
      blobClose.style.visibility = c > 0.02 ? 'inherit' : 'hidden';
      closeButton.style.translate = `${(cx - slot).toFixed(2)}px 0`;
      closeButton.style.opacity = smooth(0.45, 0.95, c).toFixed(3);
    }
    fillBar.style.scale = `${clamp(progressFill.x, 0, 1).toFixed(4)} 1`;
    if (!bloomed) return;
    shape(blobPanel, P.l.x, P.t.x, P.r.x, P.b.x);
    // The title comes with the items (the liquid gets there first).
    const lead = Math.abs((side === 'top' ? P.t.x : P.b.x) - (side === 'top' ? target.t : target.b));
    const born = items.length ? items.reduce((sum, item) => sum + clamp(item.p.x, 0, 1), 0) / items.length : 1 - clamp(lead / Math.max(1, target.b - target.t), 0, 1);
    if (labels.header) {
      header.style.opacity = smooth(0.45, 0.9, born).toFixed(3);
      header.style.translate = headerMove.x ? `0 ${headerMove.x.toFixed(2)}px` : '';
    }
    items.forEach(paintItem);
  };

  // ── The springs ────────────────────────────────────────────────────────────
  let clock = 0;
  let running = false;
  let warm = false;
  let cooling = false;
  let bloomed = false;
  let previewing = false;
  let armed = false;

  const aim = (s: Spring, to: number, f: Feel, delay = 0) => {
    s.k = f.k;
    s.c = f.c;
    if (delay > 0) {
      s.next = to;
      s.at = clock + delay;
    } else {
      s.next = null;
      s.to = to;
    }
  };
  const stop = () => {
    if (!running) return;
    running = false;
    gsap.ticker.remove(tick);
  };
  const wake = (melt: boolean) => {
    if (melt && !reduced()) {
      goo.warm(0.12);
      warm = goo.active;
      cooling = false;
    }
    if (!running) {
      running = true;
      gsap.ticker.add(tick);
    }
  };
  const allItemSprings = (fn: (s: Spring, unit: number) => void) => {
    for (const [s, unit] of fixed) fn(s, unit);
    for (const item of items) {
      fn(item.p, 200);
      fn(item.dx, 1);
      fn(item.dy, 1);
      fn(item.r, 2);
      fn(item.lift, 30);
    }
  };
  /** Everything has landed. */
  const rest = () => {
    stop();
    if (state === 'open') {
      scope.attr(root, 'data-mk-settled', '');
      if (scrolling) area?.refresh();
    } else if (bloomed) {
      bloomed = false;
      scope.attr(root, 'data-mk-bloomed', null);
      for (const name of ['left', 'top', 'width', 'height']) layer.style.removeProperty(name);
      ox = 0;
      oy = 0;
      paint();
    }
    if (goo.active && !cooling) goo.cool(0, 0.2);
    warm = false;
  };
  const tick = (_time: number, delta: number) => {
    const dt = Math.min(delta / 1000, 0.05);
    clock += dt;
    const steps = Math.max(1, Math.ceil(dt * 120));
    const h = dt / steps;
    let moving = false;
    let near = true;
    allItemSprings((s, unit) => {
      if (s.next !== null) {
        if (clock >= s.at) {
          s.to = s.next;
          s.next = null;
        } else {
          moving = true;
          near = false;
        }
      }
      for (let i = 0; i < steps; i++) {
        s.v += (s.k * (s.to - s.x) - s.c * s.v) * h;
        s.x += s.v * h;
      }
      const error = Math.abs(s.to - s.x) * unit;
      if (error > 0.25 || Math.abs(s.v) * unit > 3) moving = true;
      if (error > 3) near = false;
    });
    paint();
    // The goo cools while the last millimetres land: the bridge to the button thins and snaps.
    if (warm && near && !cooling) {
      cooling = true;
      goo.cool(0, 0.24);
    }
    if (!moving) rest();
  };
  scope.add(() => {
    stop();
    clearTimers();
    for (const effect of effects) effect.kill();
    effects.clear();
    gsap.killTweensOf([mainContent, mainButton, root]);
    goo.destroy();
  });

  // ── Items ──────────────────────────────────────────────────────────────────
  let selected: string | null = null;
  let active = 0;

  const renderItem = (item: Item) => {
    const { data, li } = item;
    li.dataset.mkId = data.id;
    li.dataset.mkTone = data.tone === 'warn' ? 'warn' : 'default';
    li.toggleAttribute('data-mk-has-image', Boolean(data.image));
    const body = document.createElement(selectable ? 'button' : 'div');
    body.dataset.mkFuseBody = '';
    body.tabIndex = -1;
    if (selectable) {
      (body as HTMLButtonElement).type = 'button';
      body.setAttribute('aria-pressed', String(selected === data.id));
    }
    const art = document.createElement('span');
    art.dataset.mkFuseArt = '';
    if (data.color) {
      art.style.setProperty('--mk-fuse-avatar', data.color);
      art.style.setProperty('--mk-fuse-avatar-text', '#fff');
    }
    if (data.image) {
      const picture = document.createElement('img');
      picture.src = data.image;
      picture.alt = '';
      picture.draggable = false;
      art.append(picture);
    } else if (data.icon) art.append(glyph(data.icon));
    else art.textContent = data.initials ?? data.label.trim().slice(0, 1).toUpperCase();
    const text = document.createElement('span');
    text.dataset.mkFuseItemText = '';
    const name = document.createElement('span');
    name.dataset.mkFuseItemLabel = '';
    name.textContent = data.label;
    text.append(name);
    if (data.sublabel) {
      const sub = document.createElement('span');
      sub.dataset.mkFuseItemSub = '';
      sub.textContent = data.sublabel;
      text.append(sub);
    }
    body.append(art, text);
    li.replaceChildren(body);
    item.body = body;
    if (data.removable) {
      const remove = make('button', 'remove');
      remove.type = 'button';
      remove.tabIndex = -1;
      remove.setAttribute('aria-label', plain(labels.remove, data.label));
      remove.innerHTML = iconSvg('close', 14);
      li.append(remove);
    }
  };
  const build = (data: FuseBloomItem): Item => {
    const li = make('li', 'item');
    const blob = make('span', 'blob', 'item');
    const item: Item = { data, li, body: li, blob, x: 0, y: 0, w: 0, h: 0, rot: 0, ox: 0, oy: 0, p: spring(), dx: spring(), dy: spring(), r: spring(), lift: spring(), off: false, arrived: false };
    renderItem(item);
    layer.insertBefore(blob, blobClose);
    return item;
  };
  const syncTabs = () => {
    active = clamp(active, 0, Math.max(0, items.length - 1));
    items.forEach((item, i) => {
      const on = i === active ? 0 : -1;
      item.body.tabIndex = on;
      const remove = item.li.querySelector<HTMLElement>('[data-mk-fuse-remove]');
      if (remove) remove.tabIndex = on;
    });
  };
  /** Count, labels and the empty note after the items changed. */
  const counted = (previous: number) => {
    count = items.reduce((sum, item) => sum + weight(item.data), 0);
    const direction: 1 | -1 = count >= previous ? 1 : -1;
    for (const element of root.querySelectorAll<HTMLElement>('[data-mk-fuse-template]')) write(element, count === previous ? 0 : direction);
    emptyNote.hidden = items.length > 0;
    frame.hidden = items.length === 0;
    const warning = items.some((item) => item.data.tone === 'warn');
    header.toggleAttribute('data-mk-warn', warning);
    describe();
    syncTabs();
  };
  /** The slots changed: each item travels from where it is to its new one. */
  const reflow = () => {
    if (!bloomed) return;
    const before = new Map(items.map((item) => [item, { x: item.x + item.w / 2, y: item.y + item.h / 2 }]));
    const headBefore = target.t + header.offsetTop;
    place(true);
    for (const item of items) {
      const from = before.get(item);
      if (from) {
        item.dx.x += from.x - (item.x + item.w / 2);
        item.dy.x += from.y - (item.y + item.h / 2);
      }
      aim(item.dx, 0, F_MOVE);
      aim(item.dy, 0, F_MOVE);
      aim(item.r, item.rot, F_MOVE);
      if (state === 'open') aim(item.p, armed ? 0.88 : 1, F_ITEM);
    }
    headerMove.x += headBefore - (target.t + header.offsetTop);
    aim(headerMove, 0, F_MOVE);
    if (state === 'open') for (const edge of ['l', 'r', 't', 'b'] as const) aim(P[edge], target[edge], F_MOVE);
    if (reduced()) {
      allItemSprings(finish);
      paint();
      return;
    }
    wake(false);
  };
  const remove = (item: Item) => {
    const at = items.indexOf(item);
    if (at < 0) return;
    const previous = count;
    const hadFocus = item.li.contains(document.activeElement);
    const neighbour = items[at + 1] ?? items[at - 1] ?? null;
    items.splice(at, 1);
    item.blob.remove();
    // It leaves the flow where it is and folds there; the others travel at once.
    const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = item.li;
    Object.assign(item.li.style, { position: 'absolute', left: `${offsetLeft}px`, top: `${offsetTop}px`, width: `${offsetWidth}px`, height: `${offsetHeight}px`, pointerEvents: 'none' });
    keep(collapse(item.li, { onComplete: () => item.li.remove() }));
    active = neighbour ? items.indexOf(neighbour) : 0;
    counted(previous);
    measureRow();
    aim(M.l, row.main.l, F_ROW);
    aim(M.r, row.main.r, F_ROW);
    reflow();
    if (!bloomed) paint();
    if (hadFocus) (neighbour?.body ?? mainButton).focus({ preventScroll: true });
    const left = items.map((entry) => entry.data);
    options.onRemove?.(item.data, left);
    root.dispatchEvent(new CustomEvent('mk:remove', { bubbles: true, detail: { id: item.data.id, item: item.data, items: left, count } }));
    announce(plain(labels.removed, item.data.label));
  };
  const setItems = (next: FuseBloomItem[]) => {
    const previous = count;
    const known = new Map(items.map((item) => [item.data.id, item]));
    items = next.map((data) => {
      const old = known.get(data.id);
      if (!old) return build(data);
      known.delete(data.id);
      // The same data keeps its nodes (and the focus in them).
      const same = JSON.stringify(old.data) === JSON.stringify(data);
      old.data = data;
      if (same) return old;
      const focused = old.li.contains(document.activeElement);
      renderItem(old);
      if (focused) old.body.focus({ preventScroll: true });
      return old;
    });
    for (const gone of known.values()) {
      gone.blob.remove();
      gone.li.remove();
    }
    for (const item of items) list.append(item.li);
    counted(previous);
    measureRow();
    reflow();
    if (!bloomed) {
      aim(M.l, state === 'idle' || state === 'open' ? row.main.l : row.result.l, F_ROW);
      aim(M.r, state === 'idle' || state === 'open' ? row.main.r : row.result.r, F_ROW);
      if (reduced()) allItemSprings(finish);
      else wake(false);
      paint();
    }
  };
  const itemAt = (target: EventTarget | null) => items.find((item) => item.li.contains(target as Node)) ?? null;
  const raise = (item: Item | null) => {
    if (!stack) return;
    for (const entry of items) {
      aim(entry.lift, entry === item ? 1 : 0, F_ROW);
      entry.li.style.zIndex = String(entry === item ? items.length + 1 : items.indexOf(entry) + 1);
      entry.blob.style.zIndex = entry.li.style.zIndex;
    }
    if (reduced()) {
      allItemSprings(finish);
      paint();
    } else wake(false);
  };
  const choose = (item: Item) => {
    selected = item.data.id;
    for (const entry of items) entry.body.setAttribute('aria-pressed', String(entry === item));
    press(item.body);
    options.onSelect?.(item.data);
    root.dispatchEvent(new CustomEvent('mk:select', { bubbles: true, detail: { id: item.data.id, item: item.data } }));
    announce(plain(labels.selected, item.data.label));
    if (closeOnSelect) later(reduced() ? 0 : 0.16, () => state === 'open' && go('idle', { focus: true }));
  };

  // ── Motion between states ──────────────────────────────────────────────────
  const order = () => [...items].sort((a, b) => Math.hypot(a.x - a.ox, a.y - a.oy) - Math.hypot(b.x - b.ox, b.y - b.oy));
  const aimItems = (goal: number, f: Feel, wait: number) => {
    const gap = (Math.min(0.05, 0.3 / Math.max(1, items.length)) * T) / 0.65;
    order().forEach((item, i) => aim(item.p, goal, f, wait + i * gap));
  };
  const aimOpen = () => {
    const leading = side === 'top' ? P.t : P.b;
    const trailing = side === 'top' ? P.b : P.t;
    aim(leading, side === 'top' ? target.t : target.b, F_LEAD);
    aim(P.l, target.l, F_PANEL, T * 0.1);
    aim(P.r, target.r, F_PANEL, T * 0.1);
    aim(trailing, side === 'top' ? target.b : target.t, F_PANEL, T * 0.24);
    aimItems(armed ? 0.88 : 1, F_ITEM, T * 0.08);
    for (const item of items) aim(item.r, item.rot, F_MOVE);
  };
  const aimClosed = () => {
    const home = homeBox();
    const leading = side === 'top' ? P.t : P.b;
    const trailing = side === 'top' ? P.b : P.t;
    aimItems(0, F_CLOSE, 0);
    aim(P.l, home.l, F_CLOSE, T * 0.04);
    aim(P.r, home.r, F_CLOSE, T * 0.04);
    aim(leading, side === 'top' ? home.t : home.b, F_CLOSE, T * 0.16);
    aim(trailing, side === 'top' ? home.b : home.t, F_CLOSE, T * 0.06);
  };
  const enter = () => {
    bloomed = true;
    scope.attr(root, 'data-mk-bloomed', '');
    const home = homeBox();
    for (const edge of ['l', 'r', 't', 'b'] as const) {
      P[edge].x = home[edge];
      P[edge].to = home[edge];
      P[edge].v = 0;
      P[edge].next = null;
    }
    for (const item of items) {
      for (const s of [item.p, item.dx, item.dy, item.lift]) Object.assign(s, { x: 0, to: 0, v: 0, next: null });
      Object.assign(item.r, { x: item.rot, to: item.rot, v: 0, next: null });
    }
    list.scrollTop = 0;
  };
  /** Point every spring at the current state and start them. */
  const drive = (instant: boolean) => {
    const opening = state === 'open';
    const fused = state === 'loading' || state === 'success' || state === 'error';
    scope.attr(root, 'data-mk-fused', fused ? '' : null);
    panel.toggleAttribute('inert', !opening);
    const pill = fused ? row.result : row.main;
    aim(M.l, pill.l, F_ROW);
    aim(M.r, pill.r, F_ROW);
    const budding = opening && !previewing;
    aim(bud, budding ? 1 : 0, F_ROW, budding ? T * 0.14 : 0);
    if (closeButton) {
      // It fades with its bud (no display: none), and leaves the tab order at once.
      closeButton.toggleAttribute('data-mk-away', !budding);
      closeButton.tabIndex = budding ? 0 : -1;
      if (budding) closeButton.removeAttribute('aria-hidden');
      else closeButton.setAttribute('aria-hidden', 'true');
    }
    // Fused, the secondary buttons are under the result pill.
    for (const part of secondary) {
      part.button.toggleAttribute('data-mk-away', fused);
      part.button.tabIndex = fused ? -1 : 0;
      if (fused) part.button.setAttribute('aria-hidden', 'true');
      else part.button.removeAttribute('aria-hidden');
    }
    if (opening) {
      // Close to the row the panel starts from the pill's target width.
      M.l.to = pill.l;
      M.r.to = pill.r;
      place();
      if (!bloomed) enter();
      aimOpen();
    } else {
      scope.attr(root, 'data-mk-settled', null);
      if (bloomed) {
        readSlots();
        aimClosed();
      }
    }
    if (instant || reduced()) {
      goo.off();
      allItemSprings(finish);
      paint();
      rest();
      return;
    }
    wake(true);
    paint();
  };

  /** Swap the pill's content: the old one blurs away, the new one pops in (after `delay` s). */
  const setContent = (key: string, delay: number, instant: boolean, force = false) => {
    const content = contents[key]!;
    gsap.killTweensOf(mainContent);
    if (mainContent.dataset.mkKey === key && !force) {
      if (!instant) keep(gsap.to(mainContent, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.25, ease: EASE.pop, clearProps: 'opacity,transform,filter' }));
      return;
    }
    mainContent.dataset.mkKey = key;
    if (instant || reduced()) {
      fill(mainContent, content);
      gsap.set(mainContent, { clearProps: 'opacity,transform,filter' });
      return;
    }
    const timeline = gsap.timeline();
    timeline
      .to(mainContent, { opacity: 0, scale: 0.9, filter: 'blur(6px)', duration: 0.14, ease: 'power2.in' })
      .call(() => {
        fill(mainContent, content);
        const drawn = mainContent.querySelector<SVGPathElement>('[data-mk-fuse-draw]');
        if (drawn) gsap.fromTo(drawn, { strokeDasharray: 24, strokeDashoffset: 24 }, { strokeDashoffset: 0, duration: 0.35, delay: 0.08, ease: 'power2.out' });
      })
      .fromTo(mainContent, { opacity: 0, scale: 0.86, filter: 'blur(6px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.3, ease: EASE.pop, clearProps: 'opacity,transform,filter' }, Math.max(0.14, delay));
    keep(timeline);
  };

  let disabled = Boolean(options.disabled);
  let state: FuseButtonState = 'idle';
  const describe = () => {
    const busy = state === 'loading';
    const done = state === 'success' || state === 'error';
    scope.attr(mainButton, 'aria-busy', busy ? 'true' : null);
    scope.attr(mainButton, 'aria-disabled', busy || done || (state === 'open' && count === 0) ? 'true' : null);
    mainButton.disabled = disabled;
    for (const part of secondary) part.button.disabled = disabled;
    if (closeButton) closeButton.disabled = disabled;
    scope.attr(root, 'data-mk-disabled', disabled ? '' : null);
    scope.attr(root, 'data-mk-empty', items.length ? null : '');
  };
  const announce = (text: string) => {
    status.textContent = '';
    later(0.05, () => {
      status.textContent = text;
    });
  };
  const roleOf = (next: FuseButtonState) => (next === 'success' || next === 'error' ? next : 'primary');
  const keyOf = (next: FuseButtonState) => (next === 'open' ? 'open' : next);

  const go = (next: FuseButtonState, { focus = false, instant = false } = {}) => {
    if (scope.disposed) return;
    const opening = next === 'open' && state !== 'open';
    state = next;
    armed = false;
    if (next !== 'open') previewing = false;
    scope.attr(root, 'data-mk-armed', null);
    scope.attr(root, 'data-mk-state', next);
    blobMain.dataset.mkRole = roleOf(next);
    // Fused, the whole row takes the result colour, so it melts into one pill (as in fuse mode).
    const rowRole = next === 'loading' || next === 'success' || next === 'error' ? roleOf(next) : 'surface';
    blobClose.dataset.mkRole = rowRole;
    for (const part of secondary) part.blob.dataset.mkRole = rowRole;
    mainButton.dataset.mkRole = roleOf(next);
    mainButton.setAttribute('aria-expanded', String(next === 'open'));
    describe();
    // The label leaves while the liquid moves: it comes back when the shape has landed.
    const key = keyOf(next);
    setContent(key, next === 'open' ? T * 0.62 : T * 0.42, instant, opening);
    const focused = document.activeElement;
    if (focused && next !== 'open' && (panel.contains(focused) || focused === closeButton)) mainButton.focus({ preventScroll: true });
    else if (focus && focused !== mainButton) mainButton.focus({ preventScroll: true });
    drive(instant);
    if (next === 'success' && !reduced() && !instant) squash.v = -9;
    if (opening && !reduced() && !instant) squash.v = 7;
    options.onStateChange?.(next);
    root.dispatchEvent(new CustomEvent('mk:state', { bubbles: true, detail: { state: next } }));
  };

  // ── Actions ────────────────────────────────────────────────────────────────
  const prompt = () => labels.prompt ?? `${plain(labels.header ?? labels.primary)}. ${items.length === 1 ? '1 elemento' : `${items.length} elementos`}.`;
  const open = (fromUser = false, preview = false) => {
    if (disabled || state !== 'idle') return;
    clearTimers();
    previewing = preview;
    go('open', { focus: fromUser });
    announce(prompt());
  };
  const cancel = (fromUser = false) => {
    if (state === 'loading' || state === 'idle') return;
    clearTimers();
    run++;
    const wasOpen = state === 'open';
    go('idle', { focus: fromUser });
    if (wasOpen) {
      options.onCancel?.();
      root.dispatchEvent(new CustomEvent('mk:cancel', { bubbles: true }));
    }
  };
  const setProgress = (value: number) => {
    const next = clamp(finite(value, 0), 0, 1);
    const shown = Math.round(next * 100);
    if (shown !== percent) {
      const up: 1 | -1 = shown > percent ? 1 : -1;
      percent = shown;
      for (const element of mainContent.querySelectorAll<HTMLElement>('[data-mk-fuse-template]')) write(element, up);
    }
    aim(progressFill, next, F_FILL);
    scope.attr(root, 'data-mk-progress', state === 'loading' && next > 0 ? '' : null);
    if (reduced()) {
      finish(progressFill);
      paint();
    } else wake(false);
  };
  let run = 0;
  const confirm = async (fromUser = false): Promise<boolean> => {
    if (disabled || state === 'loading' || state === 'success' || scope.disposed || count === 0) return false;
    const waits: unknown[] = [];
    const detail: FuseConfirmDetail = { waitUntil: (promise) => waits.push(promise), progress: setProgress };
    if (!root.dispatchEvent(new CustomEvent('mk:confirm', { bubbles: true, cancelable: true, detail }))) return false;
    const token = ++run;
    clearTimers();
    percent = 0;
    progressFill.x = 0;
    progressFill.to = 0;
    go('loading', { focus: fromUser });
    announce(plain(labels.loading));
    let ok = true;
    try {
      const result = options.onConfirm?.(detail);
      if (isPromise(result)) waits.push(result);
      else if (result === false) ok = false;
      const settled = await Promise.all(waits.map((wait) => Promise.resolve(wait)));
      if (settled.some((value) => value === false)) ok = false;
    } catch {
      ok = false;
    }
    // The items are in before the result shows.
    await pause(reduced() ? 0 : T * 0.7);
    if (scope.disposed || token !== run) return false;
    scope.attr(root, 'data-mk-progress', null);
    if (ok) {
      go('success');
      announce(plain(labels.success));
      if (!reduced()) keep(burst(mainButton, { count: 8, distance: Math.max(28, H * 0.9), size: 6, colors: ['var(--mk-fuse-success)'], ring: false }));
      if (resetAfter > 0) later(resetAfter / 1000, () => go('idle'));
    } else {
      go('error');
      announce(plain(labels.error));
      keep(shake(root, 5));
      later(1.2, () => go('open'));
    }
    return ok;
  };

  // ── Events ─────────────────────────────────────────────────────────────────
  let holding: { id: number; at: number; away: boolean } | null = null;
  /** The click that ends a hold is not an activation. */
  let skipUntil = 0;
  scope.on(mainButton, 'click', () => {
    if (performance.now() < skipUntil) return;
    if (disabled || mainButton.getAttribute('aria-disabled') === 'true') return;
    press(mainButton);
    if (state === 'idle') open(true);
    else if (state === 'open' || state === 'error') void confirm(true);
  });
  const arm = (on: boolean) => {
    armed = on;
    scope.attr(root, 'data-mk-armed', on ? '' : null);
    setContent(on ? 'release' : 'open', 0.12, false);
    aimItems(on ? 0.88 : 1, F_MOVE, 0);
    const pull = on ? 0.06 : 0;
    const home = homeBox();
    for (const edge of ['l', 'r', 't', 'b'] as const) aim(P[edge], lerp(target[edge], home[edge], pull), F_MOVE);
    if (reduced()) {
      allItemSprings(finish);
      paint();
    } else wake(false);
  };
  if (hold) {
    scope.on(mainButton, 'pointerdown', (event) => {
      const down = event as PointerEvent;
      skipUntil = 0;
      if (down.button > 0 || disabled || state !== 'idle') return;
      holding = { id: down.pointerId, at: performance.now(), away: false };
      try {
        mainButton.setPointerCapture(down.pointerId);
      } catch {
        // A pointer that is not active (a synthetic event) cannot be captured.
      }
      press(mainButton);
      open(true, true);
    });
    scope.on(mainButton, 'pointermove', (event) => {
      if (!holding || (event as PointerEvent).pointerId !== holding.id) return;
      const move = event as PointerEvent;
      const box = mainButton.getBoundingClientRect();
      const reach = 18;
      const away = move.clientX < box.left - reach || move.clientX > box.right + reach || move.clientY < box.top - reach || move.clientY > box.bottom + reach;
      if (away !== holding.away) {
        holding.away = away;
        arm(away);
      }
    });
    const release = (event: Event) => {
      const held = holding;
      if (!held || (event as PointerEvent).pointerId !== held.id) return;
      holding = null;
      skipUntil = performance.now() + 500;
      if (event.type === 'pointercancel' || held.away) cancel(true);
      else if (performance.now() - held.at < TAP) {
        // A tap on a hold button behaves like a click: it stays open.
        previewing = false;
        go('open', { focus: true });
      } else void confirm(true);
    };
    scope.on(mainButton, 'pointerup', release);
    scope.on(mainButton, 'pointercancel', release);
    scope.on(mainButton, 'contextmenu', (event) => {
      if (holding) event.preventDefault();
    });
  }
  if (closeButton) {
    scope.on(closeButton, 'click', () => {
      if (disabled) return;
      press(closeButton.firstElementChild);
      cancel(true);
    });
  }
  for (const part of secondary) {
    scope.on(part.button, 'click', () => {
      if (disabled) return;
      press(part.button.firstElementChild);
      options.onSecondary?.(part.action.id);
      root.dispatchEvent(new CustomEvent('mk:secondary', { bubbles: true, detail: { id: part.action.id } }));
    });
  }
  scope.on(list, 'click', (event) => {
    if (state !== 'open') return;
    const element = event.target as Element;
    const item = itemAt(element);
    if (!item) return;
    if (element.closest('[data-mk-fuse-remove]')) remove(item);
    else if (selectable) choose(item);
  });
  if (stack) {
    scope.on(list, 'pointerover', (event) => {
      if ((event as PointerEvent).pointerType !== 'touch') raise(itemAt(event.target));
    });
    scope.on(list, 'pointerleave', () => raise(null));
    scope.on(list, 'focusin', (event) => raise(itemAt(event.target)));
    scope.on(list, 'focusout', () => raise(null));
  }
  const focusItem = (index: number) => {
    active = clamp(index, 0, items.length - 1);
    syncTabs();
    items[active]?.body.focus({ preventScroll: scrolling ? false : true });
  };
  scope.on(root, 'keydown', (event) => {
    if (state !== 'open') return;
    const key = (event as KeyboardEvent).key;
    const on = event.target as Element;
    const item = itemAt(on);
    const rtl = getComputedStyle(root).direction === 'rtl';
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = rtl ? 'ArrowRight' : 'ArrowLeft';
    if (item) {
      const at = items.indexOf(item);
      const down = side === 'top' ? items.length : -1;
      const step = (next: number) => {
        event.preventDefault();
        if (next >= items.length || next < 0) {
          // Past the edge next to the button: back to the button.
          if ((next >= items.length && down === items.length) || (next < 0 && down === -1)) mainButton.focus();
          else focusItem(clamp(next, 0, items.length - 1));
        } else focusItem(next);
      };
      if (key === 'ArrowDown') step(at + columns);
      else if (key === 'ArrowUp') step(at - columns);
      else if (key === forward) step(at + 1);
      else if (key === back) step(at - 1);
      else if (key === 'Home') step(0);
      else if (key === 'End') step(items.length - 1);
      else if ((key === 'Delete' || key === 'Backspace') && item.data.removable) {
        event.preventDefault();
        remove(item);
      }
    } else if (on === mainButton && (key === 'ArrowUp' || key === 'ArrowDown') && items.length) {
      event.preventDefault();
      focusItem(key === 'ArrowUp' ? items.length - 1 : 0);
    } else if ((key === 'ArrowLeft' || key === 'ArrowRight') && (on === mainButton || on === closeButton || secondary.some((part) => part.button === on))) {
      const parts = [...(closeButton && !closeButton.hasAttribute('data-mk-away') ? [closeButton] : []), ...secondary.map((part) => part.button), mainButton];
      const at = parts.indexOf(on as HTMLButtonElement);
      const to = parts[at + (key === forward ? 1 : -1)];
      if (to) {
        event.preventDefault();
        to.focus();
      }
    }
  });
  scope.on(document, 'keydown', (event) => {
    if ((event as KeyboardEvent).key !== 'Escape' || state !== 'open') return;
    event.preventDefault();
    if (holding) {
      holding = null;
      skipUntil = performance.now() + 500;
    }
    cancel(true);
  });
  scope.on(document, 'pointerdown', (event) => {
    if (state === 'open' && !holding && !root.contains(event.target as Node)) cancel(false);
  });
  scope.on(root, 'focusout', (event) => {
    const next = (event as FocusEvent).relatedTarget as Node | null;
    if (state === 'open' && !holding && next && !root.contains(next)) cancel(false);
  });

  // ── Start ──────────────────────────────────────────────────────────────────
  items = (options.items ?? []).map(build);
  for (const item of items) list.append(item.li);
  scope.attr(root, 'data-mk-state', 'idle');
  panel.setAttribute('aria-label', plain(labels.header ?? labels.primary));
  counted(0);
  for (const element of root.querySelectorAll<HTMLElement>('[data-mk-fuse-template]')) write(element);
  measureRow();
  blobMain.dataset.mkRole = 'primary';
  mainButton.dataset.mkRole = 'primary';
  go('idle', { instant: true });
  M.l.x = row.main.l;
  M.r.x = row.main.r;
  paint();
  const onResize = () => {
    measureRow();
    if (state === 'idle' || state === 'open') {
      aim(M.l, row.main.l, F_ROW);
      aim(M.r, row.main.r, F_ROW);
    } else {
      aim(M.l, row.result.l, F_ROW);
      aim(M.r, row.result.r, F_ROW);
    }
    if (!running) {
      finish(M.l);
      finish(M.r);
    }
    if (bloomed && state === 'open') {
      place();
      for (const edge of ['l', 'r', 't', 'b'] as const) aim(P[edge], target[edge], F_MOVE);
      if (running) return;
      for (const edge of ['l', 'r', 't', 'b'] as const) finish(P[edge]);
    }
    paint();
  };
  // Fonts, theme tokens and the size variables change the probes: the row follows.
  if (typeof ResizeObserver === 'function') {
    let first = true;
    const watcher = scope.observe(new ResizeObserver(() => {
      if (first) {
        first = false;
        return;
      }
      onResize();
    }));
    for (const element of measure.children) watcher.observe(element);
    if (root.parentElement) watcher.observe(root.parentElement);
  }
  scope.attr(root, 'data-mk-ready', '');

  return {
    confirm: () => confirm(false),
    open: () => open(false),
    cancel: () => cancel(false),
    reset() {
      if (state === 'loading') run++;
      clearTimers();
      if (state !== 'idle') go('idle');
    },
    setDisabled(next) {
      disabled = next;
      describe();
      if (next && state === 'open') cancel(false);
    },
    get state() {
      return state;
    },
    setItems,
    remove(id) {
      const item = items.find((entry) => entry.data.id === id);
      if (item) remove(item);
    },
    setProgress,
    get items() {
      return items.map((item) => item.data);
    },
    destroy: () => scope.dispose(),
  };
}
