import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createWheelPicker, type WheelPickerInstance, type WheelPickerEntry } from './engine';

export class MkWheelPickerElement extends MkElement<WheelPickerInstance> {
  static options: Record<string, OptionType> = { items: 'json', value: 'string', name: 'string', label: 'string', disabled: 'boolean', visibleItems: 'number', itemHeight: 'number' };
  protected create(options: Record<string, unknown>) { return createWheelPicker(this, options); }
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'value' && next !== null) { this.instance.setValue(next); return; }
    if (name === 'items') { this.instance.setItems((this.options.items as WheelPickerEntry[]) ?? []); if (this.options.value !== undefined) this.instance.setValue(String(this.options.value)); return; }
    super.attributeChangedCallback(name, previous, next);
  }
  get value() { return this.instance?.value ?? ''; }
  set value(next: string) { this.setAttribute('value', next); }
  setValue(value: string, notify = false) { this.instance?.setValue(value, notify); }
  setItems(items: WheelPickerEntry[], notify = false) { this.instance?.setItems(items, notify); }
}
export const defineWheelPicker = () => defineElement('mk-wheel-picker', MkWheelPickerElement);
