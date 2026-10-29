import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createSplitView, type SplitViewInstance } from './engine';

/** <mk-split-view></mk-split-view> */
export class MkSplitViewElement extends MkElement<SplitViewInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createSplitView(this, options);
  }
}

export const defineSplitView = () => defineElement('mk-split-view', MkSplitViewElement);
