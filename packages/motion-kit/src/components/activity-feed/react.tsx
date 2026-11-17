'use client';
import { forwardRef, useImperativeHandle, useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createActivityFeed, type ActivityFeedInstance, type ActivityFeedOptions, type ActivityItem } from './engine';

export interface ActivityFeedProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>, Omit<ActivityFeedOptions, 'items'> {
  /**
   * The entries. Controlled: when the list changes, the feed animates only what is new (by `id`): entries added
   * before the current ones come in on top (behind the "novedades" pill when the reader scrolled down), entries added
   * after them flow in at the end, and any other change (an edit, a removal, a new order) re-renders in place. The
   * engine is never recreated, so scroll and pill stay. `prepend` / `append` on the handle still work.
   */
  items?: ActivityItem[];
}

/** What the next `items` mean for a feed that shows `current`: new entries on top / at the end, or a plain replacement. */
export function diffActivity(current: ActivityItem[], next: ActivityItem[]): { head: ActivityItem[]; tail: ActivityItem[] } | 'replace' {
  const known = new Map(current.map((item) => [item.id, JSON.stringify(item)]));
  if (known.size !== current.length || new Set(next.map((item) => item.id)).size !== next.length) return 'replace';
  const kept = next.filter((item) => known.has(item.id));
  // The ones that stay must be the same entries in the same order.
  if (kept.length !== current.length || kept.some((item, i) => item.id !== current[i]!.id || JSON.stringify(item) !== known.get(item.id))) return 'replace';
  const first = kept.length ? next.findIndex((item) => item.id === kept[0]!.id) : next.length;
  const last = kept.length ? next.length - 1 - [...next].reverse().findIndex((item) => item.id === kept[kept.length - 1]!.id) : next.length - 1;
  const head = next.slice(0, first);
  const tail = next.slice(last + 1);
  if (kept.length && head.length + tail.length + kept.length !== next.length) return 'replace'; // new entries between old ones
  return kept.length ? { head, tail } : 'replace';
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
  // Controlled items: same content (a new array every render) does nothing; a change flows in by id.
  const itemsKey = JSON.stringify(items ?? []);
  const applied = useRef(itemsKey);
  useIsomorphicLayoutEffect(() => {
    if (applied.current === itemsKey) return;
    applied.current = itemsKey;
    const feed = instance.current;
    if (!feed) return;
    const next = items ?? [];
    const change = diffActivity(feed.items, next);
    if (change === 'replace') feed.setItems(next);
    else {
      if (change.head.length) feed.prepend(change.head);
      if (change.tail.length) feed.append(change.tail);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsKey]);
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
