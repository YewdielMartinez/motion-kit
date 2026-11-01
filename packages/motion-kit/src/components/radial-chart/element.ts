import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createRadialChart, type RadialChartInstance } from './engine';

/** <mk-radial-chart></mk-radial-chart> */
export class MkRadialChartElement extends MkElement<RadialChartInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createRadialChart(this, options);
  }
}

export const defineRadialChart = () => defineElement('mk-radial-chart', MkRadialChartElement);
