import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createRadialChart, type RadialChartInstance, type RadialChartOptions } from './engine';

/**
 * <mk-radial-chart class="mk-chart mk-radial-chart" label="Metas del día"
 *   data='[{"label":"Pasos","value":7400,"max":10000},{"label":"Agua","value":5,"max":8}]'></mk-radial-chart>
 * sweep="270" draws a gauge. Attribute changes glide in place. Emits mk:select ({index, label, value}).
 */
export class MkRadialChartElement extends MkElement<RadialChartInstance> {
  static options: Record<string, OptionType> = { data: 'json', max: 'number', sweep: 'number', size: 'number', thickness: 'number', segments: 'number', center: 'string', label: 'string', totalLabel: 'string', legend: 'boolean', emptyLabel: 'string' };

  protected create(options: Record<string, unknown>) {
    return createRadialChart(this, options as RadialChartOptions);
  }

  attributeChangedCallback(_name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    this.instance.update({ legend: undefined, max: undefined, segments: 0, center: undefined, ...(this.options as RadialChartOptions) });
  }

  update(options: RadialChartOptions) {
    this.instance?.update(options);
  }

  select(index: number | null) {
    this.instance?.select(index);
  }
}

export const defineRadialChart = () => defineElement('mk-radial-chart', MkRadialChartElement);
