import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { blurIn, rollDigits } from '../../motion/micro';
import { arcPath, chartFrame, finite, formatNumber, onWidth, polar, round, slotColor, svg } from '../chart/parts';

/*
 * Pie chart: parts of a whole as a donut (default) or a pie, in chart's family
 * (colour slots, inverse-glass tooltip, outlined legend, a table for screen
 * readers). Slices sweep in clockwise from 12 o'clock on the swatch curve
 * (.38,.49,0,1.5) while the total in the middle rolls up; new data glides each
 * slice from its old angles. Pointing at a slice (or its legend pill, or the
 * arrows) pulls it out along its middle and dims the others; the middle of a
 * donut then says the slice, its value and share, else the tooltip does.
 */

export interface PieSlice {
  label: string;
  value: number;
  color?: string;
}

export interface PieChartOptions {
  data?: PieSlice[];
  /** Hole size as a share of the radius: 0 is a pie (default 0.62). */
  donut?: number;
  /** Degrees of surface between slices (default 1.5). */
  gap?: number;
  /** Diameter in px (default 240; it shrinks with its container). */
  size?: number;
  /** Accessible name (and table caption). */
  label?: string;
  /** The donut's middle when nothing is chosen (default 'Total'). */
  totalLabel?: string;
  legend?: boolean;
  formatValue?: (value: number) => string;
  emptyLabel?: string;
  onSelect?: (index: number | null) => void;
}

export interface PieChartInstance extends Instance {
  update(options: PieChartOptions): void;
  select(index: number | null): void;
  readonly selected: number | null;
}

const PULL = 7;

export function createPieChart(root: HTMLElement | null, initial: PieChartOptions = {}): PieChartInstance {
  if (!root) return inert({ update() {}, select() {}, selected: null });
  registerMotion();
  const scope = createScope();
  const frame = chartFrame(root, scope, 'pie');
  const { plot, canvas, keep } = frame;
  let options: PieChartOptions = { ...initial };
  let selected: number | null = null;

  const center = document.createElement('div');
  center.dataset.mkPieCenter = '';
  center.setAttribute('aria-hidden', 'true');
  const centerValue = document.createElement('strong');
  const centerLabel = document.createElement('span');
  center.append(centerValue, centerLabel);
  plot.append(center);
  scope.add(() => center.remove());

  const format = (value: number) => (options.formatValue ? options.formatValue(value) : formatNumber(value));
  const slices = () =>
    (options.data ?? [])
      .filter((slice) => finite(slice.value) && slice.value > 0)
      .map((slice, i, all) => ({ label: String(slice.label), value: slice.value, color: slice.color ?? slotColor(i, Math.max(2, all.length)) }));
  let model = slices();
  const total = () => model.reduce((sum, slice) => sum + slice.value, 0);
  const share = (value: number) => new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 1 }).format(value / (total() || 1));
  const donut = () => Math.min(0.9, Math.max(0, finite(options.donut) ? options.donut : 0.62));

  /** Each slice's angles for `values` (fractions of a turn, with the gap taken from both sides). */
  const anglesOf = (values: number[]) => {
    const sum = values.reduce((a, b) => a + b, 0) || 1;
    const pad = values.filter((v) => v > 0).length > 1 ? ((finite(options.gap) ? options.gap : 1.5) * Math.PI) / 180 : 0;
    let at = 0;
    return values.map((value) => {
      const sweep = (value / sum) * Math.PI * 2;
      const a0 = at + Math.min(pad / 2, sweep / 4);
      const a1 = at + sweep - Math.min(pad / 2, sweep / 4);
      at += sweep;
      return [a0, Math.max(a0, a1)] as [number, number];
    });
  };

  let paths: SVGPathElement[] = [];
  let shown: Array<[number, number]> = [];
  let geometry = { size: 240, cx: 120, cy: 120, outer: 112, inner: 70 };
  let glide: gsap.core.Tween | null = null;
  scope.add(() => glide?.kill());

  const measure = () => {
    const width = Math.round(plot.clientWidth || root.clientWidth || 0);
    const wanted = finite(options.size) ? options.size : 240;
    const size = Math.max(120, width ? Math.min(wanted, width) : wanted);
    const outer = size / 2 - PULL - 2;
    geometry = { size, cx: size / 2, cy: size / 2, outer, inner: outer * donut() };
    canvas.setAttribute('viewBox', `0 0 ${size} ${size}`);
    canvas.setAttribute('width', String(size));
    canvas.setAttribute('height', String(size));
    plot.style.setProperty('--mk-pie-size', `${size}px`);
  };
  scope.add(() => plot.style.removeProperty('--mk-pie-size'));

  const paint = (angles: Array<[number, number]>) => {
    shown = angles;
    const { cx, cy, outer, inner } = geometry;
    paths.forEach((path, i) => {
      const [a0, a1] = angles[i] ?? [0, 0];
      path.setAttribute('d', a1 - a0 > 1e-4 ? arcPath(cx, cy, outer, inner, a0, a1) : '');
    });
  };

  const build = () => {
    canvas.replaceChildren();
    const group = svg('g', { 'data-mk-part': 'series' });
    paths = model.map((slice, i) => {
      const path = svg('path', { 'data-mk-index': i });
      path.style.fill = slice.color;
      group.append(path);
      return path;
    });
    canvas.append(group);
  };

  const paintCenter = (animate: boolean) => {
    center.hidden = donut() < 0.35 || !model.length;
    if (center.hidden) return;
    const slice = selected === null ? null : model[selected];
    const text = slice ? format(slice.value) : format(total());
    const caption = slice ? `${slice.label} · ${share(slice.value)}` : (options.totalLabel ?? 'Total');
    const changed = centerLabel.textContent !== caption;
    if (centerValue.textContent !== text) {
      if (animate && !reduced() && centerValue.textContent) keep(rollDigits(centerValue, text, 1, 0.35));
      else centerValue.textContent = text;
    }
    centerLabel.textContent = caption;
    if (changed && animate && !reduced()) keep(blurIn(centerLabel, { from: 'soft', duration: 0.3 }));
  };

  const paintSelection = (announce: boolean) => {
    const { outer } = geometry;
    paths.forEach((path, i) => {
      const chosen = i === selected;
      path.toggleAttribute('data-mk-dim', selected !== null && !chosen);
      if (!chosen) {
        path.style.transform = '';
        return;
      }
      const [a0, a1] = shown[i] ?? [0, 0];
      const [dx, dy] = polar(0, 0, Math.min(PULL, outer * 0.06), (a0 + a1) / 2);
      path.style.transform = `translate(${round(dx)}px, ${round(dy)}px)`;
    });
    legendItems.forEach((item, i) => item.toggleAttribute('data-mk-dim', selected !== null && i !== selected));
    paintCenter(true);
    const slice = selected === null ? null : model[selected];
    // The tooltip speaks for a pie (a donut's middle already does).
    if (slice && center.hidden) {
      const [a0, a1] = shown[selected!] ?? [0, 0];
      const [x, y] = polar(geometry.cx, geometry.cy, geometry.outer * 0.7, (a0 + a1) / 2);
      frame.tip({ x, y, title: slice.label, rows: [{ name: share(slice.value), color: slice.color, value: format(slice.value) }] });
    } else frame.tip(null);
    if (announce && slice) frame.live.textContent = `${slice.label}: ${format(slice.value)}, ${share(slice.value)}`;
  };

  let legendItems: HTMLLIElement[] = [];
  const draw = (animate: boolean) => {
    glide?.kill();
    const before = shown;
    const sameCount = paths.length === model.length;
    const name = options.label ?? 'Gráfica circular';
    canvas.setAttribute('aria-label', model.length ? `${name}. ${model.length} partes, total ${format(total())}. Usa las flechas para recorrerlas.` : `${name}: ${options.emptyLabel ?? 'sin datos'}`);
    frame.fillTable(name, ['Parte', 'Valor', 'Porcentaje'], model.map((slice) => [slice.label, format(slice.value), share(slice.value)]));
    legendItems = frame.fillLegend(model.map((slice) => ({ name: slice.label, color: slice.color })), options.legend ?? true);
    legendItems.forEach((item, i) => {
      item.addEventListener('pointerenter', () => select(i));
      item.addEventListener('pointerleave', () => select(null));
    });
    frame.empty.hidden = model.length > 0;
    frame.empty.textContent = options.emptyLabel ?? 'Sin datos para mostrar';
    plot.hidden = !model.length;
    if (!model.length) {
      canvas.replaceChildren();
      paths = [];
      shown = [];
      selected = null;
      return;
    }
    if (selected !== null && selected >= model.length) selected = null;
    measure();
    if (!sameCount || !before.length) build();
    paths.forEach((path, i) => { path.style.fill = model[i]!.color; });
    const target = anglesOf(model.map((slice) => slice.value));
    const done = () => {
      paint(target);
      paintSelection(false);
    };
    if (!animate || reduced()) return done();
    const state = { t: 0 };
    if (sameCount && before.length) {
      // New data: every slice glides from its old angles.
      glide = gsap.to(state, {
        t: 1,
        duration: 0.6,
        ease: EASE.swatch,
        onUpdate: () => paint(target.map(([a0, a1], i) => [before[i]![0] + (a0 - before[i]![0]) * state.t, before[i]![1] + (a1 - before[i]![1]) * state.t])),
        onComplete: done,
      });
      paintCenter(true);
      return;
    }
    // First appearance: the slices sweep in clockwise from 12 o'clock and the total rolls up.
    paint(target.map(() => [0, 0]));
    centerValue.textContent = format(0);
    glide = gsap.to(state, {
      t: 1,
      duration: 0.9,
      ease: EASE.signature,
      onUpdate: () => paint(target.map(([a0, a1]) => [a0 * state.t, a1 * state.t])),
      onComplete: done,
    });
    paintCenter(true);
  };

  const select = (index: number | null, announce = false) => {
    if (scope.disposed) return;
    const next = index === null || !model.length ? null : ((Math.round(index) % model.length) + model.length) % model.length;
    if (next === selected) return;
    selected = next;
    paintSelection(announce);
    options.onSelect?.(selected);
    const slice = selected === null ? null : model[selected];
    root.dispatchEvent(new CustomEvent('mk:select', { bubbles: true, detail: { index: selected, label: slice?.label ?? null, value: slice?.value ?? null } }));
  };

  const indexAt = (event: PointerEvent) => {
    const target = (event.target as Element).closest('[data-mk-index]');
    return target ? Number(target.getAttribute('data-mk-index')) : null;
  };
  scope.on(canvas, 'pointermove', (event) => select(indexAt(event as PointerEvent)));
  scope.on(canvas, 'pointerdown', (event) => select(indexAt(event as PointerEvent)));
  scope.on(canvas, 'pointerleave', (event) => {
    if ((event as PointerEvent).pointerType === 'mouse') select(null);
  });
  scope.on(canvas, 'focus', () => {
    if (selected === null && model.length) select(0, true);
  });
  scope.on(canvas, 'blur', () => select(null));
  scope.on(canvas, 'keydown', (event) => {
    const key = (event as KeyboardEvent).key;
    const moves: Record<string, number | null> = { ArrowRight: (selected ?? -1) + 1, ArrowDown: (selected ?? -1) + 1, ArrowLeft: (selected ?? 1) - 1, ArrowUp: (selected ?? 1) - 1, Home: 0, End: model.length - 1, Escape: null };
    if (!(key in moves) || !model.length) return;
    event.preventDefault();
    select(moves[key]!, true);
  });
  onWidth(root, scope, () => {
    measure();
    paint(shown);
    paintSelection(false);
  });

  draw(true);

  return {
    update(next) {
      if (scope.disposed) return;
      options = { ...options, ...next };
      model = slices();
      draw(true);
    },
    select: (index) => select(index),
    get selected() {
      return selected;
    },
    destroy: () => scope.dispose(),
  };
}
