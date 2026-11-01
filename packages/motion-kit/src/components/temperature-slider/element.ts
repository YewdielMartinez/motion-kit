import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createTemperatureSlider, type TemperatureSliderInstance, type TemperatureUnit } from './engine';

/** Light DOM; attribute changes keep the current imperative value and reset baseline. */
export class MkTemperatureSliderElement extends MkElement<TemperatureSliderInstance> {
  static options: Record<string, OptionType> = {"min":"number","max":"number","step":"number","value":"number","label":"string","name":"string","disabled":"boolean","error":"string","unit":"string"};
  private baseline: number | undefined;
  private saved: number | undefined;
  private syncing = false;
  protected create(options: Record<string, unknown>) {
    const created = createTemperatureSlider(this, { ...options, value: this.saved !== undefined ? this.saved : options.value as number | undefined, defaultValue: this.baseline });
    if (this.baseline === undefined) this.baseline = created.value;
    this.saved = undefined;
    return created;
  }
  disconnectedCallback() {
    this.saved = this.instance?.value;
    super.disconnectedCallback();
  }
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || this.syncing) return;
    if (name === 'value' && (!this.instance || !this.isConnected)) {
      this.saved = next === null ? this.baseline ?? 22 : Number.isFinite(Number(next)) ? Number(next) : this.baseline ?? 22;
      return;
    }
    if (!this.instance || !this.isConnected) return;
    if (name === 'value') {
      const parsed = next === null ? this.baseline ?? 22 : Number(next);
      this.instance.setValue(parsed, false);
      return;
    }
    this.saved = this.instance.value;
    super.attributeChangedCallback(name, previous, next);
  }
  get value(): number { return this.instance?.value ?? this.saved ?? 22; }
  set value(next: number) { this.setValue(next); }
  setValue(value: number, notify = false) { if (this.instance) this.instance.setValue(value, notify); else this.saved = value; }
  reset(notify = false) { this.instance?.reset(notify); }
  get unit(): TemperatureUnit { return this.instance?.unit ?? (this.getAttribute('unit') === 'F' ? 'F' : 'C'); }
  /** Converts in place and glides; the unit, min and max attributes follow without remounting. */
  setUnit(unit: TemperatureUnit, notify = false) {
    if (!this.instance) { this.setAttribute('unit', unit); return; }
    this.instance.setUnit(unit, {}, notify);
    this.syncing = true;
    try {
      this.setAttribute('unit', this.instance.unit);
      for (const name of ['min', 'max']) this.removeAttribute(name);
    } finally { this.syncing = false; }
  }
  
}
export const defineTemperatureSlider = () => defineElement('mk-temperature-slider', MkTemperatureSliderElement);

