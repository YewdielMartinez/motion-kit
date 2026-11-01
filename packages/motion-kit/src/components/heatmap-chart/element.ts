import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createHeatmapChart, type HeatmapChartInstance, type HeatmapChartOptions } from './engine';

/** <mk-heatmap-chart></mk-heatmap-chart> */
export class MkHeatmapChartElement extends MkElement<HeatmapChartInstance> {
  static options: Record<string, OptionType> = { data: 'json', end: 'string', weeks: 'number', firstDay: 'number', locale: 'string', levels: 'number', color: 'string', unit: 'string', label: 'string', legend: 'boolean', emptyLabel: 'string' };

  protected create(options: Record<string, unknown>) {
    return createHeatmapChart(this, options);
  }

  attributeChangedCallback(_name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    this.instance.update({ legend: undefined, color: undefined, ...this.options });
  }

  update(options: HeatmapChartOptions) { this.instance?.update(options); }
  select(date: string | null) { this.instance?.select(date); }
}

export const defineHeatmapChart = () => defineElement('mk-heatmap-chart', MkHeatmapChartElement);
