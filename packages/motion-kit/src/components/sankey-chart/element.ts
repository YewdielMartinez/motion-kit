import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createSankeyChart, type SankeyChartInstance } from './engine';

/** <mk-sankey-chart></mk-sankey-chart> */
export class MkSankeyChartElement extends MkElement<SankeyChartInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createSankeyChart(this, options);
  }
}

export const defineSankeyChart = () => defineElement('mk-sankey-chart', MkSankeyChartElement);
