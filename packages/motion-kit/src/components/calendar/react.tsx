'use client';

import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createCalendar, type CalendarInstance, type CalendarOptions, type CalendarView } from './engine';
import type { DateInput } from '../../core/dates';

export interface CalendarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'>, CalendarOptions {
  /** Hide the month/week switch. */
  hideViews?: boolean;
  labels?: CalendarOptions['labels'] & { previous?: string; next?: string; today?: string; month?: string; week?: string };
}

export function Calendar({
  date, view, firstDay, locale, events, maxEvents, selected, today, labels, onSelect, onEventClick, onNavigate,
  hideViews, className, ...props
}: CalendarProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<CalendarInstance | null>(null);
  const kept = useRef<{ date?: DateInput; view?: CalendarView; selected?: DateInput | null }>({});
  const select = useLatest(onSelect);
  const eventClick = useLatest(onEventClick);
  const navigate = useLatest(onNavigate);
  useIsomorphicLayoutEffect(() => {
    const created = createCalendar(ref.current, {
      date: date ?? kept.current.date,
      view: view ?? kept.current.view,
      selected: selected !== undefined ? selected : kept.current.selected,
      firstDay, locale, events, maxEvents, today, labels,
      onSelect: (d) => select.current?.(d),
      onEventClick: (e) => eventClick.current?.(e),
      onNavigate: (r) => navigate.current?.(r),
    });
    instance.current = created;
    return () => {
      kept.current = { date: created.date, view: created.view, selected: created.selected };
      created.destroy();
      instance.current = null;
    };
    // Events and selection update in place; the rest recreates the grid.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, view, firstDay, locale, maxEvents, today]);
  // Re-index only when the events' content changes, not on every new array identity.
  const eventsKey = JSON.stringify(events ?? []);
  const firstEvents = useRef(true);
  useIsomorphicLayoutEffect(() => {
    if (firstEvents.current) { firstEvents.current = false; return; }
    instance.current?.setEvents(events ?? []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventsKey]);
  useIsomorphicLayoutEffect(() => { if (selected !== undefined) instance.current?.select(selected, false); }, [selected]);
  return (
    <div {...props} ref={ref} className={['mk-calendar', className].filter(Boolean).join(' ')}>
      <div className="mk-calendar__header">
        <h3 className="mk-calendar__title" data-mk-calendar-title />
        {!hideViews && (
          <div className="mk-calendar__views" role="group" aria-label="Vista">
            <button type="button" data-mk-calendar-view="month">{labels?.month ?? 'Mes'}</button>
            <button type="button" data-mk-calendar-view="week">{labels?.week ?? 'Semana'}</button>
          </div>
        )}
        <button type="button" className="mk-calendar__nav" data-mk-calendar-prev aria-label={labels?.previous ?? 'Anterior'}>←</button>
        <button type="button" className="mk-calendar__nav" data-mk-calendar-today>{labels?.today ?? 'Hoy'}</button>
        <button type="button" className="mk-calendar__nav" data-mk-calendar-next aria-label={labels?.next ?? 'Siguiente'}>→</button>
      </div>
      <div data-mk-calendar-grid />
    </div>
  );
}
