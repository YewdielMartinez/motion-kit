import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createFilterBuilder, type FilterBuilderInstance } from './engine';

/** <mk-filter-builder></mk-filter-builder> */
export class MkFilterBuilderElement extends MkElement<FilterBuilderInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createFilterBuilder(this, options);
  }
}

export const defineFilterBuilder = () => defineElement('mk-filter-builder', MkFilterBuilderElement);
