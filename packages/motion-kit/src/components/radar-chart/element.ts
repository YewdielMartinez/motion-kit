import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createRadarChart, type RadarChartInstance, type RadarChartOptions } from './engine';

/**
 * <mk-radar-chart class="mk-chart mk-radar-chart" label="Perfil" axes="Velocidad,Calidad,Precio,Soporte,Diseño"
 *   series='[{"name":"Ana","values":[8,6,7,9,5]}]'></mk-radar-chart>
 * Attribute changes glide in place. Emits mk:select ({index, label, values}).
 */
export class MkRadarChartElement extends MkElement<RadarChartInstance> {
  static options: Record<string, OptionType> = { axes: 'list', series: 'json', max: 'number', levels: 'number', grid: 'string', size: 'number', label: 'string', legend: 'boolean', emptyLabel: 'string' };

  protected create(options: Record<string, unknown>) {
    return createRadarChart(this, options as RadarChartOptions);
  }

  attributeChangedCallback(_name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    this.instance.update({ legend: undefined, max: undefined, ...(this.options as RadarChartOptions) });
  }

  update(options: RadarChartOptions) {
    this.instance?.update(options);
  }

  select(axis: number | null) {
    this.instance?.select(axis);
  }
}

export const defineRadarChart = () => defineElement('mk-radar-chart', MkRadarChartElement);
