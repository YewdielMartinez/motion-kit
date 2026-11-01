import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createPieChart, type PieChartInstance, type PieChartOptions } from './engine';

/**
 * <mk-pie-chart class="mk-chart mk-pie-chart" label="Ventas por canal"
 *   data='[{"label":"Tienda","value":420},{"label":"En línea","value":310}]'></mk-pie-chart>
 * donut="0" draws a pie. Attribute changes glide in place. Emits mk:select ({index, label, value}).
 */
export class MkPieChartElement extends MkElement<PieChartInstance> {
  static options: Record<string, OptionType> = { data: 'json', donut: 'number', gap: 'number', size: 'number', label: 'string', totalLabel: 'string', legend: 'boolean', emptyLabel: 'string' };

  protected create(options: Record<string, unknown>) {
    return createPieChart(this, options as PieChartOptions);
  }

  attributeChangedCallback(_name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    this.instance.update({ legend: undefined, ...(this.options as PieChartOptions) });
  }

  update(options: PieChartOptions) {
    this.instance?.update(options);
  }

  select(index: number | null) {
    this.instance?.select(index);
  }
}

export const definePieChart = () => defineElement('mk-pie-chart', MkPieChartElement);
