import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createPieChart, type PieChartInstance } from './engine';

/** <mk-pie-chart></mk-pie-chart> */
export class MkPieChartElement extends MkElement<PieChartInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createPieChart(this, options);
  }
}

export const definePieChart = () => defineElement('mk-pie-chart', MkPieChartElement);
