import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createColorPicker, type ColorPickerInstance } from './engine';

/**
 * <mk-color-picker class="mk-color-picker" value="#3b82f6" label="Color del evento"></mk-color-picker>
 * `inline` shows the panel in place; `swatches="#111,#ef4444"` sets the presets.
 * Emits mk:input (live) and mk:change (committed) with {value, color}.
 */
export class MkColorPickerElement extends MkElement<ColorPickerInstance> {
  static options: Record<string, OptionType> = {
    value: 'string',
    alpha: 'boolean',
    format: 'string',
    swatches: 'list',
    label: 'string',
    name: 'string',
    disabled: 'boolean',
    inline: 'boolean',
    eyedropper: 'boolean',
  };

  protected create(options: Record<string, unknown>) {
    return createColorPicker(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'value' && next) this.instance.setColor(next, false);
    else super.attributeChangedCallback(name, previous, next);
  }

  open() {
    this.instance?.open();
  }

  close() {
    this.instance?.close();
  }

  get value() {
    return this.instance?.value ?? '';
  }
}

export const defineColorPicker = () => defineElement('mk-color-picker', MkColorPickerElement);
