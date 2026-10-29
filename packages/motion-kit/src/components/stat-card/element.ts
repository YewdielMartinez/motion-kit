import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createStatCard, type StatCardInstance } from './engine';

/**
 * <mk-stat-card class="mk-stat-card" label="Ingresos" value="128400" previous="118900"
 *   format='{"style":"currency","currency":"MXN","maximumFractionDigits":0}' series="90,98,104,101,118,128"></mk-stat-card>
 * Changing value, previous, series or target updates it in place (the figure counts).
 */
export class MkStatCardElement extends MkElement<StatCardInstance> {
  static options: Record<string, OptionType> = {
    label: 'string',
    value: 'number',
    previous: 'number',
    format: 'json',
    locale: 'string',
    positive: 'string',
    comparison: 'string',
    series: 'list',
    target: 'number',
    countOnView: 'boolean',
  };

  protected create(options: Record<string, unknown>) {
    return createStatCard(this, normalise(options));
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'locale' || name === 'count-on-view') return super.attributeChangedCallback(name, previous, next);
    this.instance.update(normalise(this.options));
  }
}

/** The series attribute is a comma list: numbers. */
const normalise = (options: Record<string, unknown>) => ({
  ...options,
  series: Array.isArray(options.series) ? (options.series as string[]).map(Number).filter(Number.isFinite) : undefined,
});

export const defineStatCard = () => defineElement('mk-stat-card', MkStatCardElement);
