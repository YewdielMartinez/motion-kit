import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createColorArea, type ColorAreaInstance } from './engine';

/**
 * <mk-color-area class="mk-color-area" value="#ff8800"></mk-color-area>
 * Emits mk:input / mk:change ({value, color}). Changing `value` glides the thumb.
 */
export class MkColorAreaElement extends MkElement<ColorAreaInstance> {
  static options: Record<string, OptionType> = { value: 'string', label: 'string', step: 'number', name: 'string', disabled: 'boolean' };

  protected create(options: Record<string, unknown>) {
    return createColorArea(this, options);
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

export const defineColorArea = () => defineElement('mk-color-area', MkColorAreaElement);
