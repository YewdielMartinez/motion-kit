import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createSlideConfirm, type SlideConfirmInstance } from './engine';

/** <mk-slide-confirm></mk-slide-confirm> */
export class MkSlideConfirmElement extends MkElement<SlideConfirmInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createSlideConfirm(this, options);
  }
}

export const defineSlideConfirm = () => defineElement('mk-slide-confirm', MkSlideConfirmElement);
