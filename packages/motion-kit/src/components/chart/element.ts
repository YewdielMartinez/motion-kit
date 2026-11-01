import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createChart, type ChartInstance, type ChartOptions } from './engine';

/**
 * <mk-chart class="mk-chart" type="bar" stacked label="Sesiones por semana"
 *   labels="S1,S2,S3" series='[{"name":"Ana","values":[4,6,5]},{"name":"Luis","values":[2,3,4]}]'></mk-chart>
 * Attribute changes redraw in place. Emits mk:select ({index, label, values, x, y, series}); tooltip="false" leaves the card to chart-tooltip.
 */
export class MkChartElement extends MkElement<ChartInstance> {
  static options: Record<string, OptionType> = {
    type: 'string',
    labels: 'list',
    series: 'json',
    points: 'json',
    stacked: 'boolean',
    barStyle: 'string', barTrack: 'boolean', barFill: 'string', barWidth: 'number', curve: 'string',
    label: 'string',
    height: 'number',
    emptyLabel: 'string',
    legend: 'boolean',
    tooltip: 'boolean',
    axis: 'boolean',
    endLabel: 'boolean',
  };

  protected create(options: Record<string, unknown>) {
    return createChart(this, options as ChartOptions);
  }

  attributeChangedCallback(_name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    this.instance.update({ stacked: false, barTrack: false, barStyle: undefined, barFill: undefined, barWidth: undefined, curve: undefined, legend: undefined, ...(this.options as ChartOptions) });
  }

  update(options: ChartOptions) {
    this.instance?.update(options);
  }

  select(index: number | null) {
    this.instance?.select(index);
  }
}

export const defineChart = () => defineElement('mk-chart', MkChartElement);
