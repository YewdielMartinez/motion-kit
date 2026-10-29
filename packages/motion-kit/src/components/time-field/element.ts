import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createTimeField, type TimeFieldInstance } from './engine';

/**
 * <mk-time-field class="mk-time-field" value="09:30" minute-step="15" name="hora"></mk-time-field>
 * Emits mk:change ({value}: 24 h text, null while incomplete).
 */
export class MkTimeFieldElement extends MkElement<TimeFieldInstance> {
  static options: Record<string, OptionType> = {
    value: 'string',
    locale: 'string',
    hourCycle: 'number',
    seconds: 'boolean',
    minuteStep: 'number',
    min: 'string',
    max: 'string',
    label: 'string',
    name: 'string',
    disabled: 'boolean',
    readOnly: 'boolean',
  };

  protected create(options: Record<string, unknown>) {
    return createTimeField(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'value') this.instance.setValue(next);
    else super.attributeChangedCallback(name, previous, next);
  }

  get value() {
    return this.instance?.value ?? null;
  }
}

export const defineTimeField = () => defineElement('mk-time-field', MkTimeFieldElement);
