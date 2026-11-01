import { gsap, registerMotion } from '../../core/gsap';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';

/*
 * HeatmapChart: what it does and where its parameters come from (kit file, timings).
 * Contract: works on existing markup, takes defaults from core/timing.ts,
 * respects reduced motion, and destroy() leaves the DOM as it found it.
 */

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface HeatmapChartOptions {}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface HeatmapChartInstance extends Instance {}

export function createHeatmapChart(root: HTMLElement | null, options: HeatmapChartOptions = {}): HeatmapChartInstance {
  if (!root) {
    warnOnce('heatmap-chart: missing root');
    return inert();
  }
  registerMotion();
  const scope = createScope();
  const ctx = gsap.context(() => {});
  void options;
  root.dataset.mkReady = '';

  return {
    destroy() {
      scope.dispose();
      ctx.revert();
      delete root.dataset.mkReady;
    },
  };
}
