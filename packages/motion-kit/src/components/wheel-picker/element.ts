import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createWheelPicker, type WheelPickerInstance, type WheelPickerEntry, type WheelPickerOptions } from './engine';

export class MkWheelPickerElement extends MkElement<WheelPickerInstance> {
  static options: Record<string, OptionType> = { items: 'json', value: 'string', name: 'string', label: 'string', disabled: 'boolean', visibleItems: 'number', itemHeight: 'number' };
  private savedValue: string | undefined;
  private savedItems: WheelPickerEntry[] | undefined;
  protected create(options: Record<string, unknown>) { return createWheelPicker(this, { ...options, ...(this.savedItems ? { items: this.savedItems } : {}), value: this.savedValue ?? options.value } as WheelPickerOptions); }
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next) return;
    if (name === 'items') this.savedItems = undefined;
    if (!this.instance) { if (name === 'value') this.savedValue = next ?? undefined; return; }
    if (name === 'value' && next !== null) { this.instance.setValue(next); return; }
    if (name === 'items') { this.instance.setItems((this.options.items as WheelPickerEntry[]) ?? []); if (this.options.value !== undefined) this.instance.setValue(String(this.options.value)); return; }
    this.savedValue = name === 'value' ? undefined : this.instance.value;
    this.instance.destroy();
    this.instance = this.create(this.options);
  }
  disconnectedCallback() { this.savedValue = this.instance?.value ?? this.savedValue; super.disconnectedCallback(); }
  get value() { return this.instance?.value ?? ''; }
  set value(next: string) { this.setAttribute('value', next); }
  setValue(value: string, notify = false) { this.instance?.setValue(value, notify); }
  setItems(items: WheelPickerEntry[], notify = false) { this.savedItems = items.map(item => typeof item === 'string' ? item : { ...item }); this.instance?.setItems(items, notify); }
}
export const defineWheelPicker = () => defineElement('mk-wheel-picker', MkWheelPickerElement);
