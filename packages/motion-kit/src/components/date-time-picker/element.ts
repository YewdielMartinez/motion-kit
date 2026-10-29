import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createDateTimePicker, type DateTimePickerInstance } from './engine';

/**
 * <mk-date-time-picker class="mk-date-time-picker" value="2026-11-23T10:30" minute-step="15" name="cita"></mk-date-time-picker>
 * Emits mk:change ({value: 'YYYY-MM-DDTHH:MM' | null}).
 */
export class MkDateTimePickerElement extends MkElement<DateTimePickerInstance> {
  static options: Record<string, OptionType> = {
    value: 'string',
    min: 'string',
    max: 'string',
    locale: 'string',
    hourCycle: 'number',
    minuteStep: 'number',
    firstDay: 'number',
    unavailable: 'list',
    today: 'string',
    label: 'string',
    name: 'string',
    disabled: 'boolean',
  };

  protected create(options: Record<string, unknown>) {
    return createDateTimePicker(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'value') this.instance.setValue(next);
    else super.attributeChangedCallback(name, previous, next);
  }

  open() {
    this.instance?.open();
  }

  close() {
    this.instance?.close();
  }

  get value() {
    return this.instance?.value ?? null;
  }
}

export const defineDateTimePicker = () => defineElement('mk-date-time-picker', MkDateTimePickerElement);
