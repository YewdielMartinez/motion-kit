import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createMultiSelect, type MultiSelectInstance } from './engine';

/** <mk-multi-select></mk-multi-select> */
export class MkMultiSelectElement extends MkElement<MultiSelectInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createMultiSelect(this, options);
  }
}

export const defineMultiSelect = () => defineElement('mk-multi-select', MkMultiSelectElement);
