import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createStretchSlider, type StretchSliderInstance } from './engine';

/**
 * <mk-stretch-slider class="mk-stretch-slider" label="Volumen" left-icon="volume_mute" right-icon="volume_up" value="40"></mk-stretch-slider>
 * Empty, it makes its input; an authored <input type="range"> inside is used (forms, SSR).
 * Emits `mk:input` ({value}) on every change and `mk:change` ({value, previous}) when it settles.
 * `el.formatValue = (n) => `${n} %`` formats the value and aria-valuetext.
 * Attribute changes rebuild the engine and keep the edited value (unless `value` itself changed).
 */
export class MkStretchSliderElement extends MkElement<StretchSliderInstance> {
  static options: Record<string, OptionType> = {
    min: 'number',
    max: 'number',
    step: 'number',
    value: 'number',
    isStepped: 'boolean',
    stepSize: 'number',
    leftIcon: 'string',
    rightIcon: 'string',
    maxOverflow: 'number',
    showValue: 'boolean',
    valuePosition: 'string',
    name: 'string',
    label: 'string',
    disabled: 'boolean',
    trackColor: 'string',
    fillColor: 'string',
    iconColor: 'string',
    height: 'string',
    activeHeight: 'string',
  };

  private format: ((value: number) => string) | undefined;

  /** Formatter for the value and aria-valuetext (code, so a property rather than an attribute). */
  get formatValue() {
    return this.format;
  }

  set formatValue(format: ((value: number) => string) | undefined) {
    this.format = format;
    this.rebuild(true);
  }

  protected create(options: Record<string, unknown>) {
    return createStretchSlider(this, { ...options, formatValue: this.format });
  }

  private rebuild(keepValue: boolean) {
    if (!this.isConnected || !this.instance) return;
    const value = this.instance.value;
    this.instance.destroy();
    this.instance = this.create(keepValue ? { ...this.options, value } : { value, ...this.options });
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous !== next) this.rebuild(name !== 'value');
  }

  setValue(value: number, notify?: boolean) {
    this.instance?.setValue(value, notify);
  }

  get value() {
    return this.instance?.value;
  }
}

export const defineStretchSlider = () => defineElement('mk-stretch-slider', MkStretchSliderElement);
