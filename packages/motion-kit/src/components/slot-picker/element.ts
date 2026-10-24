import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createSlotPicker, type SlotPickerInstance, type SlotSource } from './engine';

/** Light DOM: supply the [data-mk-slot-days] and [data-mk-slot-times] markup shown in the README. */
export class MkSlotPickerElement extends MkElement<SlotPickerInstance> {
  static options: Record<string, OptionType> = {
    date: 'string', value: 'string', slots: 'json', min: 'string', max: 'string', closedDays: 'json', firstDay: 'number', locale: 'string',
  };

  protected create(options: Record<string, unknown>) {
    return createSlotPicker(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.isConnected || !this.instance) return;
    if (name === 'slots') {
      this.instance.setSlots((this.options.slots as SlotSource | undefined) ?? []);
      return;
    }
    // Keep the visitor's pick unless the value itself changed.
    const value = this.instance.value ?? (this.instance.date ? this.instance.date : undefined);
    this.instance.destroy();
    this.instance = this.create({ ...(name !== 'value' && value ? (typeof value === 'string' ? { value } : { date: value }) : {}), ...this.options });
  }
}

export const defineSlotPicker = () => defineElement('mk-slot-picker', MkSlotPickerElement);
