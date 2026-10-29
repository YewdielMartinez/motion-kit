import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createActivityFeed, type ActivityFeedInstance } from './engine';

/** <mk-activity-feed></mk-activity-feed> */
export class MkActivityFeedElement extends MkElement<ActivityFeedInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createActivityFeed(this, options);
  }
}

export const defineActivityFeed = () => defineElement('mk-activity-feed', MkActivityFeedElement);
