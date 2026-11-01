import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createTreeView, type TreeNode, type TreeViewInstance } from './engine';

/**
 * <mk-tree-view class="mk-tree-view" checkable search
 *   nodes='[{"id":"a","label":"Proyectos","children":[{"id":"a1","label":"Melon"}]}]'></mk-tree-view>
 * Emits mk:select ({id, node}), mk:check ({checked}), mk:expand ({id, expanded}).
 */
export class MkTreeViewElement extends MkElement<TreeViewInstance> {
  static options: Record<string, OptionType> = { nodes: 'json', checkable: 'boolean', checked: 'list', expanded: 'list', selected: 'string', search: 'string', label: 'string', icons: 'boolean', draggable: 'boolean' };

  protected create(options: Record<string, unknown>) {
    // search="" (present without text) turns the field on with its default placeholder.
    const search = this.hasAttribute('search') ? (this.getAttribute('search') || true) : undefined;
    const expanded = this.getAttribute('expanded') === 'all' ? true : options.expanded;
    return createTreeView(this, { ...options, search, expanded } as Parameters<typeof createTreeView>[1]);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'nodes') {
      try {
        this.instance.setNodes(JSON.parse(next ?? '[]') as TreeNode[]);
      } catch {
        // Malformed JSON: keep the current nodes.
      }
    } else if (name === 'selected') this.instance.select(next);
    else super.attributeChangedCallback(name, previous, next);
  }
}

export const defineTreeView = () => defineElement('mk-tree-view', MkTreeViewElement);
