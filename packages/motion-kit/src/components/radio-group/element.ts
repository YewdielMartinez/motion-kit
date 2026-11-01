import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createRadioGroup, type RadioGroupInstance } from './engine';

/** Light DOM; attribute changes keep the current imperative value and reset baseline. */
export class MkRadioGroupElement extends MkElement<RadioGroupInstance> {
  static options: Record<string, OptionType> = {"items":"json","value":"string","name":"string","label":"string","disabled":"boolean","required":"boolean","error":"string","variant":"string"};
  private baseline: string | null | undefined;
  private saved: string | null | undefined;
  protected create(options: Record<string, unknown>) {
    const created = createRadioGroup(this, { ...options, value: this.saved !== undefined ? this.saved : options.value as string | null | undefined, defaultValue: this.baseline });
    if (this.baseline === undefined) this.baseline = created.value;
    this.saved = undefined;
    return created;
  }
  disconnectedCallback() {
    this.saved = this.instance?.value;
    super.disconnectedCallback();
  }
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next) return;
    if (name === 'value' && (!this.instance || !this.isConnected)) {
      this.saved = next === null ? this.baseline ?? null : next;
      return;
    }
    if (!this.instance || !this.isConnected) return;
    if (name === 'value') {
      const parsed = next === null ? this.baseline ?? null : next;
      this.instance.setValue(parsed, false);
      return;
    }
    this.saved = this.instance.value;
    super.attributeChangedCallback(name, previous, next);
  }
  get value(): string | null { return this.instance?.value ?? this.saved ?? null; }
  set value(next: string | null) { this.setValue(next); }
  setValue(value: string | null, notify = false) { if (this.instance) this.instance.setValue(value, notify); else this.saved = value; }
  reset(notify = false) { this.instance?.reset(notify); }
  
}
export const defineRadioGroup = () => defineElement('mk-radio-group', MkRadioGroupElement);

