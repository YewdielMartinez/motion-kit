import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createColorSlider, type ColorSliderInstance } from './engine';

/**
 * <mk-color-slider class="mk-color-slider" channel="hue" value="#ff8800" show-value></mk-color-slider>
 * Emits mk:input / mk:change ({value, color}). Changing `value` glides the thumb.
 */
export class MkColorSliderElement extends MkElement<ColorSliderInstance> {
  static options: Record<string, OptionType> = { channel: 'string', value: 'string', label: 'string', orientation: 'string', step: 'number', showValue: 'boolean', name: 'string', disabled: 'boolean' };

  protected create(options: Record<string, unknown>) {
    return createColorSlider(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'value' && next) this.instance.setColor(next, false);
    else super.attributeChangedCallback(name, previous, next);
  }

  get value() {
    return this.instance?.value ?? '';
  }
}

export const defineColorSlider = () => defineElement('mk-color-slider', MkColorSliderElement);
