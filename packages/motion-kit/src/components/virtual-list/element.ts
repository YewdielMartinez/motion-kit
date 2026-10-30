import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createVirtualList, type VirtualListInstance } from './engine';

/**
 * <mk-virtual-list class="mk-virtual-list" item-height="44" selectable="multiple" items='["Uno","Dos", …]'></mk-virtual-list>
 * Or an authored <ul><li>…</li></ul>. element.instance.setRenderer((item, i, row) => …) draws richer rows.
 * Emits mk:select ({keys, items}).
 */
export class MkVirtualListElement extends MkElement<VirtualListInstance> {
  static options: Record<string, OptionType> = {
    items: 'json',
    itemHeight: 'number',
    estimatedHeight: 'number',
    overscan: 'number',
    selectable: 'string',
    selected: 'list',
    label: 'string',
    emptyLabel: 'string',
    locale: 'string',
  };

  protected create(options: Record<string, unknown>) {
    // selectable="" or "true" → one at a time; "multiple" → several.
    const raw = this.getAttribute('selectable');
    const selectable = raw === null || raw === 'false' ? false : raw === 'multiple' ? 'multiple' : 'single';
    return createVirtualList(this, { ...options, selectable });
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'items') {
      try {
        this.instance.setItems(JSON.parse(next ?? '[]') as unknown[]);
      } catch {
        // Malformed JSON: keep the current rows.
      }
    } else if (name === 'selected') this.instance.select((next ?? '').split(',').map((key) => key.trim()).filter(Boolean));
    else super.attributeChangedCallback(name, previous, next);
  }
}

export const defineVirtualList = () => defineElement('mk-virtual-list', MkVirtualListElement);
