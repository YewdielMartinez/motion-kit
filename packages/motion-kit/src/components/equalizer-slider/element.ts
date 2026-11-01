import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createEqualizerSlider, type EqualizerSliderInstance } from './engine';

/** Light DOM; attribute changes keep the current imperative value and reset baseline. */
export class MkEqualizerSliderElement extends MkElement<EqualizerSliderInstance> {
  static options: Record<string, OptionType> = {"min":"number","max":"number","step":"number","value":"number","label":"string","name":"string","disabled":"boolean","error":"string","waveform":"json","bars":"number"};
  private baseline: number | undefined;
  private saved: number | undefined;
  protected create(options: Record<string, unknown>) {
    const created = createEqualizerSlider(this, { ...options, value: this.saved !== undefined ? this.saved : options.value as number | undefined, defaultValue: this.baseline });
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
      this.saved = next === null ? this.baseline ?? 60 : Number.isFinite(Number(next)) ? Number(next) : this.baseline ?? 60;
      return;
    }
    if (!this.instance || !this.isConnected) return;
    if (name === 'value') {
      const parsed = next === null ? this.baseline ?? 60 : Number(next);
      this.instance.setValue(parsed, false);
      return;
    }
    this.saved = this.instance.value;
    super.attributeChangedCallback(name, previous, next);
  }
  get value(): number { return this.instance?.value ?? this.saved ?? 60; }
  set value(next: number) { this.setValue(next); }
  setValue(value: number, notify = false) { if (this.instance) this.instance.setValue(value, notify); else this.saved = value; }
  reset(notify = false) { this.instance?.reset(notify); }
  
}
export const defineEqualizerSlider = () => defineElement('mk-equalizer-slider', MkEqualizerSliderElement);

