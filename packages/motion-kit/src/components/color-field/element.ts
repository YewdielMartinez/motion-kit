import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createColorField, type ColorFieldInstance } from './engine';

/**
 * <mk-color-field class="mk-color-field" value="#ff8800" format="hex"></mk-color-field>
 * Emits mk:change ({value, color}) when a new colour is committed.
 */
export class MkColorFieldElement extends MkElement<ColorFieldInstance> {
  static options: Record<string, OptionType> = { value: 'string', format: 'string', alpha: 'boolean', label: 'string', name: 'string', disabled: 'boolean', readOnly: 'boolean' };

  protected create(options: Record<string, unknown>) {
    return createColorField(this, options);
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

export const defineColorField = () => defineElement('mk-color-field', MkColorFieldElement);
