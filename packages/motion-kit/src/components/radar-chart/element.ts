import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createRadarChart, type RadarChartInstance } from './engine';

/** <mk-radar-chart></mk-radar-chart> */
export class MkRadarChartElement extends MkElement<RadarChartInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createRadarChart(this, options);
  }
}

export const defineRadarChart = () => defineElement('mk-radar-chart', MkRadarChartElement);
