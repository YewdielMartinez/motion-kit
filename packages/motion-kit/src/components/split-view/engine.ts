import { registerMotion } from '../../core/gsap';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { createResizablePanel, type PanelOrientation } from '../resizable-panel/engine';

/*
 * Split view: two areas side by side (or one over the other) with
 * resizable-panel's separator between them: it drags with a rubber band at the
 * limits, keys, snaps a side shut when dragged well past its minimum, and a
 * double click centres it back. Its buttons shut either side and open it
 * again (.3 s, swing). setRatio() glides to a split (.45 s, signature). Under
 * `stackBelow` pixels of width the areas stack, the separator turning with
 * them. The split can be remembered (storageKey).
 */

export type SplitSide = 'start' | 'end';

export interface SplitViewOptions {
  /** 'horizontal' (default): side by side; 'vertical': one over the other. */
  orientation?: PanelOrientation;
  /** The first area's share, 0–1 (default .5). */
  ratio?: number;
  /** Smallest share of an area in percent (default 15). */
  min?: number;
  /** Which sides can shut: true (default) both, 'start', 'end' or false. */
  collapsible?: boolean | SplitSide;
  /** Stack the areas when the view is narrower than this many pixels (default 0: never). */
  stackBelow?: number;
  storageKey?: string;
  /** Names of the two areas (default 'Primera área', 'Segunda área'; or their data-label). */
  labels?: [string, string];
  /** After a change of the split ends. */
  onChange?: (ratio: number) => void;
  onCollapse?: (side: SplitSide | null) => void;
}

export interface SplitViewInstance extends Instance {
  setRatio(ratio: number, animate?: boolean): void;
  collapse(side: SplitSide): void;
  /** Open the side that is shut. */
  expand(): void;
  toggle(side: SplitSide): void;
  readonly ratio: number;
  readonly collapsed: SplitSide | null;
  readonly orientation: PanelOrientation;
}

export function createSplitView(root: HTMLElement | null, options: SplitViewOptions = {}): SplitViewInstance {
  const areas = root ? [...root.children].filter((child): child is HTMLElement => child instanceof HTMLElement) : [];
  if (!root || areas.length !== 2) {
    return inert({ setRatio() {}, collapse() {}, expand() {}, toggle() {}, ratio: 0.5, collapsed: null, orientation: 'horizontal' as PanelOrientation });
  }
  registerMotion();
  const scope = createScope();
  const ratio = Math.min(1, Math.max(0, Number.isFinite(options.ratio) ? options.ratio! : 0.5));
  const sides = options.collapsible === false ? [] : options.collapsible === 'start' ? [0] : options.collapsible === 'end' ? [1] : [0, 1];
  const preferred: PanelOrientation = options.orientation === 'vertical' ? 'vertical' : 'horizontal';
  const sideOf = (index: number): SplitSide => (index === 0 ? 'start' : 'end');
  scope.attr(root, 'data-mk-split', '');
  const panel = createResizablePanel(root, {
    orientation: preferred,
    sizes: [ratio * 100, (1 - ratio) * 100],
    min: options.min ?? 15,
    collapsible: sides,
    handleButtons: sides.length > 0,
    storageKey: options.storageKey,
    labels: options.labels ?? [areas[0]!.dataset.label ?? 'Primera área', areas[1]!.dataset.label ?? 'Segunda área'],
    onResizeEnd: (sizes) => options.onChange?.(Math.round(sizes[0]! * 10) / 1000),
    onCollapse: (index, shut) => options.onCollapse?.(shut ? sideOf(index) : null),
  });
  scope.add(() => panel.destroy());

  // Narrow: stacked.
  if (options.stackBelow && options.stackBelow > 0 && typeof ResizeObserver === 'function') {
    const limit = options.stackBelow;
    scope.observe(
      new ResizeObserver(() => {
        const width = root.getBoundingClientRect().width;
        panel.setOrientation(width && width < limit ? 'vertical' : preferred);
      }),
    ).observe(root);
  }

  const collapsedSide = () => (panel.collapsed.includes(0) ? 'start' : panel.collapsed.includes(1) ? 'end' : null);
  return {
    setRatio(next, animate = true) {
      const share = Math.min(1, Math.max(0, next));
      panel.setSizes([share * 100, (1 - share) * 100], animate);
    },
    collapse(side) {
      const other = side === 'start' ? 1 : 0;
      if (panel.collapsed.includes(other)) panel.expand(other);
      panel.collapse(side === 'start' ? 0 : 1);
    },
    expand() {
      for (const index of panel.collapsed) panel.expand(index);
    },
    toggle(side) {
      const index = side === 'start' ? 0 : 1;
      if (panel.collapsed.includes(index)) panel.expand(index);
      else this.collapse(side);
    },
    get ratio() {
      return Math.round(panel.sizes[0]! * 10) / 1000;
    },
    get collapsed() {
      return collapsedSide();
    },
    get orientation() {
      return panel.orientation;
    },
    destroy: () => scope.dispose(),
  };
}
