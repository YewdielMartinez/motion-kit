import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createTagInput, type TagInputInstance } from './engine';

/** <mk-tag-input></mk-tag-input> */
export class MkTagInputElement extends MkElement<TagInputInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createTagInput(this, options);
  }
}

export const defineTagInput = () => defineElement('mk-tag-input', MkTagInputElement);
