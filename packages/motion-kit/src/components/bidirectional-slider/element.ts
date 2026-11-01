import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createBidirectionalSlider, type BidirectionalSliderInstance } from './engine';

/** <mk-bidirectional-slider></mk-bidirectional-slider> */
export class MkBidirectionalSliderElement extends MkElement<BidirectionalSliderInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createBidirectionalSlider(this, options);
  }
}

export const defineBidirectionalSlider = () => defineElement('mk-bidirectional-slider', MkBidirectionalSliderElement);
