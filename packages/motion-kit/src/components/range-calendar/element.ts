import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createRangeCalendar, type RangeCalendarInstance } from './engine';

/**
 * <mk-range-calendar class="mk-range-calendar" start="2026-11-23" end="2026-11-26" visible-months="2"
 *   unavailable="2026-12-24,2026-12-25"></mk-range-calendar>
 * Emits mk:change ({start, end, length}). Changing start/end moves the range.
 */
export class MkRangeCalendarElement extends MkElement<RangeCalendarInstance> {
  static options: Record<string, OptionType> = {
    start: 'string',
    end: 'string',
    month: 'string',
    visibleMonths: 'number',
    firstDay: 'number',
    min: 'string',
    max: 'string',
    unavailable: 'list',
    locale: 'string',
    today: 'string',
  };

  protected create(options: Record<string, unknown>) {
    const { start, end, ...rest } = options as { start?: string; end?: string };
    return createRangeCalendar(this, { ...rest, value: start && end ? { start, end } : null });
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'start' || name === 'end') {
      const start = this.getAttribute('start');
      const end = this.getAttribute('end');
      this.instance.setValue(start && end ? { start, end } : null);
    } else super.attributeChangedCallback(name, previous, next);
  }

  get value() {
    return this.instance?.value ?? null;
  }
}

export const defineRangeCalendar = () => defineElement('mk-range-calendar', MkRangeCalendarElement);
