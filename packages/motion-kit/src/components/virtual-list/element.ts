import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createVirtualList, type VirtualListInstance } from './engine';

/** <mk-virtual-list></mk-virtual-list> */
export class MkVirtualListElement extends MkElement<VirtualListInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createVirtualList(this, options);
  }
}

export const defineVirtualList = () => defineElement('mk-virtual-list', MkVirtualListElement);
