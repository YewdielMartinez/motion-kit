import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createRatingScale, type RatingScaleInstance } from './engine';

/** Light DOM; attribute changes keep the current imperative value and reset baseline. */
export class MkRatingScaleElement extends MkElement<RatingScaleInstance> {
  static options: Record<string, OptionType> = {"min":"number","max":"number","value":"number","variant":"string","labels":"json","label":"string","name":"string","disabled":"boolean","required":"boolean","error":"string"};
  private baseline: number | null | undefined;
  private saved: number | null | undefined;
  protected create(options: Record<string, unknown>) {
    const created = createRatingScale(this, { ...options, value: this.saved !== undefined ? this.saved : options.value as number | null | undefined, defaultValue: this.baseline });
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
      this.saved = next === null ? this.baseline ?? null : Number.isFinite(Number(next)) ? Number(next) : this.baseline ?? null;
      return;
    }
    if (!this.instance || !this.isConnected) return;
    if (name === 'value') {
      const parsed = next === null ? this.baseline ?? null : Number(next);
      this.instance.setValue(parsed, false);
      return;
    }
    this.saved = this.instance.value;
    super.attributeChangedCallback(name, previous, next);
  }
  get value(): number | null { return this.instance?.value ?? this.saved ?? null; }
  set value(next: number | null) { this.setValue(next); }
  setValue(value: number | null, notify = false) { if (this.instance) this.instance.setValue(value, notify); else this.saved = value; }
  reset(notify = false) { this.instance?.reset(notify); }
  
}
export const defineRatingScale = () => defineElement('mk-rating-scale', MkRatingScaleElement);

