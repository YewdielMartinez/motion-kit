'use client';
import { forwardRef, useImperativeHandle, useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createActivityFeed, type ActivityFeedInstance, type ActivityFeedOptions, type ActivityItem } from './engine';

export interface ActivityFeedProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>, Omit<ActivityFeedOptions, 'items'> {
  /** Initial entries; later activity goes through the handle (prepend / append). */
  items?: ActivityItem[];
}

export interface ActivityFeedHandle {
  prepend(items: ActivityItem[]): void;
  append(items: ActivityItem[]): void;
}

/** <ActivityFeed ref={feed} items={recent} onLoadMore={loadOlder} />, then feed.current.prepend(live). */
export const ActivityFeed = forwardRef<ActivityFeedHandle, ActivityFeedProps>(function ActivityFeed({ items, locale, label, emptyLabel, onLoadMore, scroller, labels, density, avatars, badges, dividers, className, ...props }, handle) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<ActivityFeedInstance | null>(null);
  const load = useLatest(onLoadMore);
  // Same texts in a new object keep the feed.
  const labelsKey = JSON.stringify(labels ?? {});
  useImperativeHandle(handle, () => ({ prepend: (next) => instance.current?.prepend(next), append: (next) => instance.current?.append(next) }), []);
  useIsomorphicLayoutEffect(() => {
    const created = createActivityFeed(ref.current, { items, locale, label, emptyLabel, scroller, labels, density, avatars, badges, dividers, onLoadMore: onLoadMore ? () => load.current?.() ?? [] : undefined });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale, label, emptyLabel, Boolean(onLoadMore), scroller, labelsKey]);
  // The looks change in place: the feed keeps its entries, scroll and the pill.
  useIsomorphicLayoutEffect(() => {
    instance.current?.setDensity(density ?? 'regular');
  }, [density]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setAvatars(avatars !== false);
  }, [avatars]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setBadges(badges !== false);
  }, [badges]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setDividers(Boolean(dividers));
  }, [dividers]);
  return <div {...props} ref={ref} className={['mk-activity-feed', className].filter(Boolean).join(' ')} />;
});
