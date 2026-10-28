import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createRangeSlider, type RangeSliderInstance, type RangeValue } from './engine';

/**
 * <mk-range-slider class="mk-range-slider" min="0" max="100" step="5" label="Precio" value="[20,80]">
 *   <div data-mk-range-track><input type="range" data-mk-range-input value="20"><input type="range" data-mk-range-input value="80"></div>
 *   <output data-mk-range-output></output>
 * </mk-range-slider>
 * Empty, it makes its input(s). Emits `mk:input` while dragging and `mk:change` ({value, previous}) on commit.
 * `el.formatValue = (n) => `${n} €`` formats the output and aria-valuetext.
 */
export class MkRangeSliderElement extends MkElement<RangeSliderInstance> {
  static options: Record<string, OptionType> = { min: 'number', max: 'number', step: 'number', value: 'json', disabled: 'boolean', name: 'string', label: 'string' };

  private format: ((value: number) => string) | undefined;

  /** Formatter for the output and aria-valuetext (code, so a property rather than an attribute). */
  get formatValue() {
    return this.format;
  }

  set formatValue(format: ((value: number) => string) | undefined) {
    this.format = format;
    this.rebuild(true);
  }

  protected create(options: Record<string, unknown>) {
    return createRangeSlider(this, { ...options, formatValue: this.format });
  }

  /** Rebuild with the current attributes; keepValue keeps the edited value over the `value` attribute. */
  private rebuild(keepValue: boolean) {
    if (!this.isConnected || !this.instance) return;
    const value = this.instance.value;
    this.instance.destroy();
    this.instance = this.create(keepValue ? { ...this.options, value } : { value, ...this.options });
  }

  // Bounds rebuild the engine but keep the edited value unless `value` is set.
  attributeChangedCallback(_name: string, previous: string | null, next: string | null) {
    if (previous !== next) this.rebuild(false);
  }

  setValue(value: RangeValue, notify?: boolean) {
    this.instance?.setValue(value, notify);
  }

  get value() {
    return this.instance?.value;
  }
}

export const defineRangeSlider = () => defineElement('mk-range-slider', MkRangeSliderElement);
