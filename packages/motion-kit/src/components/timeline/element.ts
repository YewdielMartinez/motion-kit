import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createTimeline, type TimelineInstance } from './engine';

/** <mk-timeline></mk-timeline> */
export class MkTimelineElement extends MkElement<TimelineInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createTimeline(this, options);
  }
}

export const defineTimeline = () => defineElement('mk-timeline', MkTimelineElement);
