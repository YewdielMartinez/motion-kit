import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createTreeView, type TreeViewInstance } from './engine';

/** <mk-tree-view></mk-tree-view> */
export class MkTreeViewElement extends MkElement<TreeViewInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createTreeView(this, options);
  }
}

export const defineTreeView = () => defineElement('mk-tree-view', MkTreeViewElement);
