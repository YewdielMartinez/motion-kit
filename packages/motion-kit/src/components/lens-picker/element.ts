import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createLensPicker, type LensPickerEntry, type LensPickerInstance, type LensPickerOptions, type LensPickerUpdate } from './engine';

const LIVE = ['name', 'label', 'side', 'radius', 'spread', 'visible', 'blur', 'fade', 'ticks', 'loop', 'disabled', 'color', 'metaColor', 'tickColor', 'markColor', 'lineColor'] as const;

/** <mk-lens-picker options='[…]' value="…" name="…"></mk-lens-picker> */
export class MkLensPickerElement extends MkElement<LensPickerInstance> {
  static options: Record<string, OptionType> = {
    options: 'json', value: 'string', defaultValue: 'string', name: 'string', label: 'string', side: 'string',
    radius: 'number', spread: 'number', visible: 'number', blur: 'number', fade: 'number', ticks: 'boolean', loop: 'boolean', disabled: 'boolean',
    color: 'string', metaColor: 'string', tickColor: 'string', markColor: 'string', lineColor: 'string',
  };
  private savedValue: string | undefined;
  private savedOptions: LensPickerEntry[] | undefined;

  protected create(options: Record<string, unknown>) {
    return createLensPicker(this, { ...options, ...(this.savedOptions ? { options: this.savedOptions } : {}), value: this.savedValue ?? (options.value as string | undefined) } as LensPickerOptions);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next) return;
    if (name === 'options') this.savedOptions = undefined;
    if (!this.instance) {
      if (name === 'value') this.savedValue = next ?? undefined;
      return;
    }
    if (name === 'value') {
      if (next !== null) this.instance.setValue(next);
      return;
    }
    if (name === 'options') {
      this.instance.setOptions((this.options.options as LensPickerEntry[]) ?? []);
      if (this.options.value !== undefined) this.instance.setValue(String(this.options.value));
      return;
    }
    if (name === 'default-value') return;
    // Presentation changes in place: the ring keeps its position and does not replay its entrance.
    const current = this.options as Partial<LensPickerUpdate>;
    this.instance.update(Object.fromEntries(LIVE.map((key) => [key, current[key]])));
  }

  disconnectedCallback() {
    this.savedValue = this.instance?.value ?? this.savedValue;
    super.disconnectedCallback();
  }

  get value() { return this.instance?.value ?? ''; }
  set value(next: string) { this.setAttribute('value', next); }
  setValue(value: string, notify = false) { this.instance?.setValue(value, notify); }
  setOptions(options: LensPickerEntry[], notify = false) {
    this.savedOptions = options.map((option) => (typeof option === 'string' ? option : { ...option }));
    this.instance?.setOptions(options, notify);
  }
}

export const defineLensPicker = () => defineElement('mk-lens-picker', MkLensPickerElement);
