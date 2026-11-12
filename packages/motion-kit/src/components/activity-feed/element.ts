import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createActivityFeed, type ActivityFeedInstance, type ActivityItem } from './engine';

/**
 * <mk-activity-feed class="mk-activity-feed" items='[{"id":"1","actor":"Ana Gómez","action":"comentó en","target":"Tarea 12","time":"2026-11-23T09:12","kind":"comment"}]'>
 * </mk-activity-feed>. element.prepend([...]) / element.append([...]) for live and older activity.
 * The page scrolls it: scroller="auto" (or "window", or a CSS selector). Other languages:
 * labels='{"loadMore":"Load more","newItems":"{count} new","end":"No more activity"}'.
 */
export class MkActivityFeedElement extends MkElement<ActivityFeedInstance> {
  static options: Record<string, OptionType> = { items: 'json', locale: 'string', label: 'string', emptyLabel: 'string', scroller: 'string', labels: 'json' };

  protected create(options: Record<string, unknown>) {
    const scroller = options.scroller;
    // A selector names the scrolling element; 'auto' and 'window' pass through.
    if (typeof scroller === 'string' && scroller !== 'auto' && scroller !== 'window') options = { ...options, scroller: document.querySelector<HTMLElement>(scroller) ?? 'auto' };
    return createActivityFeed(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'items') {
      try {
        this.instance.setItems(JSON.parse(next ?? '[]') as ActivityItem[]);
      } catch {
        // Malformed JSON: keep the current entries.
      }
    } else super.attributeChangedCallback(name, previous, next);
  }

  /** New activity on top (not Element.prepend). */
  prependItems(items: ActivityItem[]) {
    this.instance?.prepend(items);
  }

  appendItems(items: ActivityItem[]) {
    this.instance?.append(items);
  }
}

export const defineActivityFeed = () => defineElement('mk-activity-feed', MkActivityFeedElement);
