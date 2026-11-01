import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createSankeyChart, type SankeyChartInstance, type SankeyChartOptions } from './engine';

/**
 * <mk-sankey-chart class="mk-chart mk-sankey-chart" label="Embudo de ventas"
 *   nodes='[{"id":"visitas","label":"Visitas"},{"id":"carrito","label":"Carrito"}]'
 *   links='[{"source":"visitas","target":"carrito","value":420}]'></mk-sankey-chart>
 * Attribute changes glide in place. Emits mk:select ({index, source, target, value}).
 */
export class MkSankeyChartElement extends MkElement<SankeyChartInstance> {
  static options: Record<string, OptionType> = { nodes: 'json', links: 'json', height: 'number', nodeWidth: 'number', nodePadding: 'number', label: 'string', emptyLabel: 'string' };

  protected create(options: Record<string, unknown>) {
    return createSankeyChart(this, options as SankeyChartOptions);
  }

  attributeChangedCallback(_name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    this.instance.update(this.options as SankeyChartOptions);
  }

  update(options: SankeyChartOptions) {
    this.instance?.update(options);
  }

  select(index: number | null) {
    this.instance?.select(index);
  }
}

export const defineSankeyChart = () => defineElement('mk-sankey-chart', MkSankeyChartElement);
