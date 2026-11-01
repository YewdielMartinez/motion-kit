import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createBidirectionalSlider, type BidirectionalSliderInstance } from './engine';

/**
 * <mk-bidirectional-slider class="mk-bidirectional-slider" label="Volumen" icons="volume" value="20"></mk-bidirectional-slider>
 * A value either side of an origin; the fill grows from it. Emits mk:input and mk:change ({value}).
 */
export class MkBidirectionalSliderElement extends MkElement<BidirectionalSliderInstance> {
  static options: Record<string, OptionType> = {
    min: 'number',
    max: 'number',
    origin: 'number',
    step: 'number',
    value: 'number',
    disabled: 'boolean',
    name: 'string',
    label: 'string',
    icons: 'string',
  };

  protected create(options: Record<string, unknown>) {
    return createBidirectionalSlider(this, { ...options, icons: options.icons === 'none' ? false : (options.icons as 'signs' | 'volume' | undefined) });
  }

  get value() {
    return this.instance?.value ?? 0;
  }

  set value(next: number) { this.setValue(next); }
  setValue(value: number, notify = false) { this.instance?.setValue(value, notify); }
  reset(notify = false) { this.instance?.reset(notify); }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (name === 'value' && this.instance) {
      this.instance.setValue(Number(next ?? this.options.origin ?? 0));
      return;
    }
    super.attributeChangedCallback(name, previous, next);
  }
}

export const defineBidirectionalSlider = () => defineElement('mk-bidirectional-slider', MkBidirectionalSliderElement);
