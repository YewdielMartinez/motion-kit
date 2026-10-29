import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createFilterBuilder, type FilterBuilderInstance } from './engine';
import type { FilterField, FilterGroup } from '../../core/filter';

/**
 * <mk-filter-builder class="mk-filter-builder"
 *   fields='[{"key":"estado","label":"Estado","type":"select","options":[{"value":"activo","label":"Activo"}]},{"key":"monto","label":"Monto","type":"number"}]'>
 * </mk-filter-builder>
 * Emits mk:change ({value, summary}).
 */
export class MkFilterBuilderElement extends MkElement<FilterBuilderInstance> {
  static options: Record<string, OptionType> = { fields: 'json', value: 'json', maxDepth: 'number', label: 'string', summary: 'boolean' };

  protected create(options: Record<string, unknown>) {
    return createFilterBuilder(this, options as { fields?: FilterField[] });
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'value' && next) {
      try {
        this.instance.setValue(JSON.parse(next) as FilterGroup);
      } catch {
        // Malformed JSON: keep the current filter.
      }
    } else super.attributeChangedCallback(name, previous, next);
  }

  get value() {
    return this.instance?.value ?? null;
  }
}

export const defineFilterBuilder = () => defineElement('mk-filter-builder', MkFilterBuilderElement);
