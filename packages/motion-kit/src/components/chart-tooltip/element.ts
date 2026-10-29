import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createChartTooltip, type ChartTooltipInstance } from './engine';

/**
 * <mk-chart-tooltip class="mk-chart-tooltip" share total>
 *   <mk-chart class="mk-chart" tooltip="false" …></mk-chart>
 * </mk-chart-tooltip>
 * Over another chart give it labels, series (JSON), align, inset (JSON), min and max.
 * Emits mk:index-change ({index, pinned}).
 */
export class MkChartTooltipElement extends MkElement<ChartTooltipInstance> {
  static options: Record<string, OptionType> = {
    labels: 'list',
    series: 'json',
    align: 'string',
    inset: 'json',
    min: 'number',
    max: 'number',
    delta: 'boolean',
    share: 'boolean',
    total: 'boolean',
    sort: 'boolean',
    pin: 'boolean',
    label: 'string',
  };

  protected create(options: Record<string, unknown>) {
    return createChartTooltip(this, options);
  }

  attributeChangedCallback(_name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    this.instance.update(this.options);
  }
}

export const defineChartTooltip = () => defineElement('mk-chart-tooltip', MkChartTooltipElement);
