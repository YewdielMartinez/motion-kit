import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createTimeline, type TimelineEvent, type TimelineInstance } from './engine';

/**
 * <mk-timeline class="mk-timeline" events='[{"id":"1","title":"Pedido recibido","time":"2026-11-23T09:12","status":"done"}]'>
 * </mk-timeline> — or authored <ol><li data-status data-time>Title<p>Description</p></li></ol>.
 */
export class MkTimelineElement extends MkElement<TimelineInstance> {
  static options: Record<string, OptionType> = { events: 'json', layout: 'string', group: 'boolean', relative: 'boolean', locale: 'string', label: 'string' };

  protected create(options: Record<string, unknown>) {
    return createTimeline(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'events') {
      try {
        this.instance.setEvents(JSON.parse(next ?? '[]') as TimelineEvent[]);
      } catch {
        // Malformed JSON: keep the current events.
      }
    } else super.attributeChangedCallback(name, previous, next);
  }

  add(event: TimelineEvent, at?: 'start' | 'end') {
    this.instance?.add(event, at);
  }
}

export const defineTimeline = () => defineElement('mk-timeline', MkTimelineElement);
