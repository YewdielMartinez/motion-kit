import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createCalendar, type CalendarEvent, type CalendarInstance } from './engine';

/** Light DOM: supply the header and the [data-mk-calendar-grid] shown in the README. */
export class MkCalendarElement extends MkElement<CalendarInstance> {
  static options: Record<string, OptionType> = {
    date: 'string', view: 'string', firstDay: 'number', locale: 'string', maxEvents: 'number', events: 'json', selected: 'string', today: 'string',
  };

  protected create(options: Record<string, unknown>) {
    return createCalendar(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.isConnected || !this.instance) return;
    if (name === 'events') {
      this.instance.setEvents((this.options.events as CalendarEvent[] | undefined) ?? []);
      return;
    }
    // Keep where the visitor is unless the changed attribute says otherwise.
    const { date, view, selected } = this.instance;
    this.instance.destroy();
    this.instance = this.create({ date, view, selected, ...this.options });
  }
}

export const defineCalendar = () => defineElement('mk-calendar', MkCalendarElement);
