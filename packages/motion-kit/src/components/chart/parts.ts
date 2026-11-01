import { gsap, EASE } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import type { Scope } from '../../core/scope';

/*
 * The parts the round and flow charts (pie, radar, radial, sankey, heatmap)
 * share with chart: the same plot, inverse-glass tooltip, outlined legend,
 * screen-reader table and colour slots, so they read as one family and use
 * chart.css. Each chart draws its own marks.
 */

export const SVG_NS = 'http://www.w3.org/2000/svg';
export const SLOTS = 8;

export const svg = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}) => {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, String(value));
  return element;
};
export const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
export const round = (n: number) => Math.round(n * 100) / 100;

/** The colour of slot `i`: monochrome alone, --mk-chart-N for up to 8, a neutral past them. */
export const slotColor = (i: number, total = SLOTS) => (total === 1 ? 'var(--mk-chart-mono)' : i < SLOTS ? `var(--mk-chart-${i + 1})` : 'var(--mk-chart-other)');

export const formatNumber = (value: number) => new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value);

/** A point on a circle: angle 0 is 12 o'clock, clockwise. */
export const polar = (cx: number, cy: number, r: number, angle: number) => [cx + r * Math.sin(angle), cy - r * Math.cos(angle)] as const;

/** An annular sector (a pie slice when `inner` is 0) from angle `a0` to `a1`. */
export function arcPath(cx: number, cy: number, outer: number, inner: number, a0: number, a1: number) {
  const sweep = Math.min(a1 - a0, Math.PI * 2 - 1e-4);
  const end = a0 + sweep;
  const large = sweep > Math.PI ? 1 : 0;
  const [x0, y0] = polar(cx, cy, outer, a0);
  const [x1, y1] = polar(cx, cy, outer, end);
  if (inner <= 0) return `M${round(cx)},${round(cy)}L${round(x0)},${round(y0)}A${round(outer)},${round(outer)} 0 ${large} 1 ${round(x1)},${round(y1)}Z`;
  const [x2, y2] = polar(cx, cy, inner, end);
  const [x3, y3] = polar(cx, cy, inner, a0);
  return `M${round(x0)},${round(y0)}A${round(outer)},${round(outer)} 0 ${large} 1 ${round(x1)},${round(y1)}L${round(x2)},${round(y2)}A${round(inner)},${round(inner)} 0 ${large} 0 ${round(x3)},${round(y3)}Z`;
}

export interface TipRow {
  name: string;
  color?: string;
  value: string;
}

export interface ChartFrame {
  plot: HTMLDivElement;
  canvas: SVGSVGElement;
  tooltip: HTMLDivElement;
  empty: HTMLParagraphElement;
  legend: HTMLUListElement;
  table: HTMLTableElement;
  live: HTMLSpanElement;
  /** Fill and show the tooltip near (x, y) in plot px; null hides it. */
  tip(at: { x: number; y: number; title: string; rows: TipRow[] } | null): void;
  /** One outlined pill per item; `type` picks the swatch's shape. */
  fillLegend(items: Array<{ name: string; color: string }>, show: boolean, type?: string): HTMLLIElement[];
  /** The values for screen readers: a caption, the column heads and the rows. */
  fillTable(caption: string, head: string[], rows: string[][]): void;
  keep(animation: gsap.core.Animation | null | undefined): void;
}

/** The plot, tooltip, legend and table of a chart, removed by the scope. The root gets .mk-chart for chart.css. */
export function chartFrame(root: HTMLElement, scope: Scope, kind: string): ChartFrame {
  if (!root.classList.contains('mk-chart')) {
    root.classList.add('mk-chart');
    scope.add(() => {
      root.classList.remove('mk-chart');
      if (!root.classList.length) root.removeAttribute('class');
    });
  }
  scope.attr(root, 'data-mk-chart-type', kind);
  const made = <K extends keyof HTMLElementTagNameMap>(tag: K, parent: Element = root) => {
    const element = document.createElement(tag);
    parent.append(element);
    scope.add(() => element.remove());
    return element;
  };
  const plot = made('div');
  plot.dataset.mkChartPlot = '';
  const canvas = svg('svg');
  canvas.dataset.mkChartSvg = '';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('tabindex', '0');
  canvas.setAttribute('focusable', 'true');
  plot.append(canvas);
  const tooltip = made('div', plot);
  tooltip.dataset.mkChartTooltip = '';
  tooltip.setAttribute('aria-hidden', 'true');
  tooltip.hidden = true;
  const empty = made('p');
  empty.dataset.mkChartEmpty = '';
  empty.hidden = true;
  const legend = made('ul');
  legend.dataset.mkChartLegend = '';
  const table = made('table');
  table.dataset.mkChartTable = '';
  table.className = 'mk-sr-only';
  const live = made('span');
  live.className = 'mk-sr-only';
  live.setAttribute('role', 'status');
  scope.attr(root, 'data-mk-ready', '');

  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null | undefined) => {
    if (!animation) return;
    effects.add(animation);
    // Finished ones leave as new ones arrive: the animation's own onComplete stays untouched.
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };
  scope.add(() => {
    for (const effect of effects) effect.kill();
    effects.clear();
    gsap.killTweensOf(tooltip);
  });

  const tip: ChartFrame['tip'] = (at) => {
    if (!at) {
      if (!tooltip.hidden && !reduced()) {
        gsap.killTweensOf(tooltip, 'opacity,scale');
        keep(gsap.to(tooltip, { opacity: 0, scale: 0.94, duration: 0.15, ease: 'power2.in', onComplete: () => {
          tooltip.hidden = true;
        } }));
      } else tooltip.hidden = true;
      return;
    }
    tooltip.replaceChildren();
    const title = document.createElement('strong');
    title.textContent = at.title;
    tooltip.append(title);
    for (const each of at.rows) {
      const row = document.createElement('span');
      row.dataset.mkChartRow = '';
      const swatch = document.createElement('i');
      if (!each.color || /--mk-(text|chart-mono|muted)/.test(each.color)) swatch.dataset.mkMono = '';
      else swatch.style.background = each.color;
      const name = document.createElement('span');
      name.textContent = each.name;
      const amount = document.createElement('b');
      amount.textContent = each.value;
      row.append(swatch, name, amount);
      tooltip.append(row);
    }
    const appearing = tooltip.hidden;
    tooltip.hidden = false;
    const width = plot.clientWidth || 300;
    const height = plot.clientHeight || 240;
    const tipW = tooltip.offsetWidth || 160;
    const tipH = tooltip.offsetHeight || 60;
    // Beside the point, towards the middle of the plot, inside it.
    const left = round(Math.max(0, Math.min(width - tipW, at.x > width / 2 ? at.x - 16 - tipW : at.x + 16)));
    const top = round(Math.max(0, Math.min(height - tipH, at.y - tipH - 12)));
    if (appearing || reduced()) {
      gsap.killTweensOf(tooltip);
      gsap.set(tooltip, { x: left, y: top });
      if (!reduced()) keep(gsap.fromTo(tooltip, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.25, ease: EASE.pop }));
      else gsap.set(tooltip, { opacity: 1, scale: 1 });
    } else {
      gsap.killTweensOf(tooltip, 'opacity,scale');
      gsap.set(tooltip, { opacity: 1, scale: 1 });
      keep(gsap.to(tooltip, { x: left, y: top, duration: 0.25, ease: 'power3.out', overwrite: 'auto' }));
    }
  };

  const fillLegend: ChartFrame['fillLegend'] = (items, show, type = 'bar') => {
    legend.replaceChildren();
    legend.hidden = !show || !items.length;
    if (legend.hidden) return [];
    return items.map((item) => {
      const li = document.createElement('li');
      const swatch = document.createElement('span');
      swatch.dataset.mkChartSwatch = '';
      swatch.dataset.mkType = type;
      swatch.style.background = item.color;
      swatch.style.color = item.color;
      swatch.setAttribute('aria-hidden', 'true');
      const name = document.createElement('span');
      name.textContent = item.name;
      li.append(swatch, name);
      legend.append(li);
      return li;
    });
  };

  const fillTable: ChartFrame['fillTable'] = (caption, head, rows) => {
    table.replaceChildren();
    const cap = document.createElement('caption');
    cap.textContent = caption;
    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    for (const text of head) {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = text;
      headRow.append(th);
    }
    thead.append(headRow);
    const body = document.createElement('tbody');
    for (const cells of rows) {
      const row = document.createElement('tr');
      cells.forEach((text, i) => {
        const cell = document.createElement(i ? 'td' : 'th');
        if (!i) (cell as HTMLTableCellElement).scope = 'row';
        cell.textContent = text;
        row.append(cell);
      });
      body.append(row);
    }
    table.append(cap, thead, body);
  };

  return { plot, canvas, tooltip, empty, legend, table, live, tip, fillLegend, fillTable, keep };
}

/** Calls `draw` again when the root changes width (on the next frame, once). */
export function onWidth(root: HTMLElement, scope: Scope, draw: () => void) {
  if (typeof ResizeObserver !== 'function') return;
  let width = 0;
  let frame = 0;
  const observer = scope.observe(
    new ResizeObserver(() => {
      const next = Math.round(root.clientWidth);
      if (!next || next === width) return;
      const first = !width;
      width = next;
      if (first) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    }),
  );
  observer.observe(root);
  scope.add(() => cancelAnimationFrame(frame));
}
