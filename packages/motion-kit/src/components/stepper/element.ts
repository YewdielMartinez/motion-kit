import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createStepper, type StepperInstance } from './engine';

/** Light DOM; attribute changes keep the current imperative value and reset baseline. */
export class MkStepperElement extends MkElement<StepperInstance> {
  static options: Record<string, OptionType> = {"items":"json","value":"number","label":"string","name":"string","variant":"string","linear":"boolean","disabled":"boolean","readOnly":"boolean"};
  private baseline: number | undefined;
  private saved: number | undefined;
  protected create(options: Record<string, unknown>) {
    const created = createStepper(this, { ...options, value: this.saved !== undefined ? this.saved : options.value as number | undefined, defaultValue: this.baseline });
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
      this.saved = next === null ? this.baseline ?? 0 : Number.isFinite(Number(next)) ? Number(next) : this.baseline ?? 0;
      return;
    }
    if (!this.instance || !this.isConnected) return;
    if (name === 'value') {
      const parsed = next === null ? this.baseline ?? 0 : Number(next);
      this.instance.setValue(parsed, false);
      return;
    }
    this.saved = this.instance.value;
    super.attributeChangedCallback(name, previous, next);
  }
  get value(): number { return this.instance?.value ?? this.saved ?? 0; }
  set value(next: number) { this.setValue(next); }
  setValue(value: number, notify = false) { if (this.instance) this.instance.setValue(value, notify); else this.saved = value; }
  reset(notify = false) { this.instance?.reset(notify); }
  next(notify = true) { this.instance?.next(notify); }
  previous(notify = true) { this.instance?.previous(notify); }
}
export const defineStepper = () => defineElement('mk-stepper', MkStepperElement);

