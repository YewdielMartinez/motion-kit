import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createEditableTable, type EditableTableInstance } from './engine';
import type { DataRow } from '../data-table/engine';

/**
 * <mk-editable-table class="mk-editable-table" new-row='{"estado":"nuevo"}'
 *   columns='[{"key":"producto","label":"Producto","required":true},{"key":"precio","label":"Precio","type":"number","min":0}]'
 *   rows='[{"id":1,"producto":"Taza","precio":189}]'></mk-editable-table>
 * Emits mk:change ({changes}) and mk:save ({changes}); listen to mk:save to send them (the engine keeps them as saved).
 */
export class MkEditableTableElement extends MkElement<EditableTableInstance> {
  static options: Record<string, OptionType> = {
    columns: 'json',
    rows: 'json',
    rowKey: 'string',
    caption: 'string',
    pageSize: 'number',
    selectable: 'boolean',
    search: 'string',
    filters: 'boolean',
    columnsMenu: 'boolean',
    newRow: 'json',
    locale: 'string',
  };

  protected create(options: Record<string, unknown>) {
    const raw = this.getAttribute('search');
    const search = raw === null || raw === '' ? true : raw === 'false' ? false : raw;
    const template = options.newRow as DataRow | undefined;
    return createEditableTable<DataRow>(this, { ...options, search, newRow: template ? () => ({ ...template }) : undefined } as Parameters<typeof createEditableTable>[1]);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'rows') {
      try {
        this.instance.setRows(JSON.parse(next ?? '[]') as DataRow[]);
      } catch {
        // Malformed JSON: keep the current rows.
      }
    } else super.attributeChangedCallback(name, previous, next);
  }
}

export const defineEditableTable = () => defineElement('mk-editable-table', MkEditableTableElement);
