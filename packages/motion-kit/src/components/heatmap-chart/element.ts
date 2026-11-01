import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createHeatmapChart, type HeatmapChartInstance } from './engine';

/** <mk-heatmap-chart></mk-heatmap-chart> */
export class MkHeatmapChartElement extends MkElement<HeatmapChartInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createHeatmapChart(this, options);
  }
}

export const defineHeatmapChart = () => defineElement('mk-heatmap-chart', MkHeatmapChartElement);
