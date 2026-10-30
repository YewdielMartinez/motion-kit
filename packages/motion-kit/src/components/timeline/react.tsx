'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect } from '../../react/use-recipe';
import { createTimeline, type TimelineEvent, type TimelineInstance, type TimelineOptions } from './engine';

export interface TimelineProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>, Omit<TimelineOptions, 'events'> {
  events: TimelineEvent[];
}

/**
 * <Timeline events={history} group />. Changing `events` updates in place: an event added at either end grows in,
 * one that changes state recolours its dot, one that goes folds away.
 */
export function Timeline({ events, layout, group, relative, locale, label, className, ...props }: TimelineProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<TimelineInstance | null>(null);
  const shown = useRef<TimelineEvent[]>(events);
  useIsomorphicLayoutEffect(() => {
    const created = createTimeline(ref.current, { events: shown.current, layout, group, relative, locale, label });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, group, relative, locale, label]);
  const key = JSON.stringify(events);
  useIsomorphicLayoutEffect(() => {
    const timeline = instance.current;
    const before = shown.current;
    shown.current = events;
    if (!timeline || JSON.stringify(timeline.events) === key) return;
    const ids = new Set(before.map((event) => event.id));
    const fresh = events.filter((event) => !ids.has(event.id));
    const kept = events.filter((event) => ids.has(event.id));
    const gone = before.filter((old) => !events.some((event) => event.id === old.id));
    const stayed = before.filter((old) => !gone.includes(old));
    const sameOrder = kept.every((event, i) => stayed[i]?.id === event.id);
    /** The events that stayed take their changes (a new state recolours a dot). */
    const patch = () => {
      for (const event of kept) {
        const old = before.find((entry) => entry.id === event.id);
        // Keys the new version dropped are cleared too.
        if (old && JSON.stringify(old) !== JSON.stringify(event)) timeline.update(event.id, { ...Object.fromEntries(Object.keys(old).map((name) => [name, undefined])), ...event });
      }
    };
    const first = events[0]?.id;
    const last = events[events.length - 1]?.id;
    // One event added at an end grows in; one taken out folds away; anything else is redrawn.
    if (sameOrder && !gone.length && fresh.length === 1 && (fresh[0]!.id === first || fresh[0]!.id === last)) {
      patch();
      timeline.add(fresh[0]!, fresh[0]!.id === first ? 'start' : 'end');
    } else if (sameOrder && !fresh.length && gone.length <= 1) {
      patch();
      if (gone[0]) timeline.remove(gone[0].id);
    } else timeline.setEvents(events);
  }, [key]);
  return <div {...props} ref={ref} className={['mk-timeline', className].filter(Boolean).join(' ')} />;
}
