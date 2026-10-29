import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createDateRangePicker, type DateRangePickerInstance } from './engine';

/**
 * <mk-date-range-picker class="mk-date-range-picker" start="2026-11-23" end="2026-11-26" name="viaje"
 *   presets='[{"label":"Puente","start":"2026-12-05","end":"2026-12-08"}]'></mk-date-range-picker>
 * Emits mk:change ({start, end, length}) for valid ranges.
 */
export class MkDateRangePickerElement extends MkElement<DateRangePickerInstance> {
  static options: Record<string, OptionType> = {
    start: 'string',
    end: 'string',
    min: 'string',
    max: 'string',
    unavailable: 'list',
    firstDay: 'number',
    locale: 'string',
    today: 'string',
    label: 'string',
    name: 'string',
    presets: 'json',
    disabled: 'boolean',
  };

  protected create(options: Record<string, unknown>) {
    const { start, end, ...rest } = options as { start?: string; end?: string };
    return createDateRangePicker(this, { ...rest, value: start && end ? { start, end } : null });
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'start' || name === 'end') {
      const start = this.getAttribute('start');
      const end = this.getAttribute('end');
      this.instance.setValue(start && end ? { start, end } : null);
    } else super.attributeChangedCallback(name, previous, next);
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

export const defineDateRangePicker = () => defineElement('mk-date-range-picker', MkDateRangePickerElement);
