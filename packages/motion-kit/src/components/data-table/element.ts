import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createDataTable, type DataRow, type DataTableDensity, type DataTableInstance, type DataTableLabels, type DataTableReflow } from './engine';

/**
 * <mk-data-table class="mk-data-table" selectable page-size="10" sort="monto:desc"
 *   columns='[{"key":"cliente","label":"Cliente"},{"key":"monto","label":"Monto","type":"number"}]'
 *   rows='[{"id":1,"cliente":"Ana","monto":1200}]' actions='[{"id":"editar","label":"Editar"}]'></mk-data-table>
 * Emits mk:sort, mk:select, mk:action, mk:bulk-action, mk:page and mk:filter.
 * Looks: density="compact|regular|spacious", striped, dividers="false". Other languages:
 * labels='{"filters":"Filters","columns":"Columns","range":"{from}–{to} of {total}"}'. They change in place.
 * Narrow box: reflow="auto|always|never" and reflow-at="640" stack each row into a card. row-actions='[{"id":"archivar",
 * "label":"Archivar"}]' swipe in that layout; reorderable adds a handle column (mk:reorder with the new order).
 */
export class MkDataTableElement extends MkElement<DataTableInstance> {
  static options: Record<string, OptionType> = {
    columns: 'json',
    rows: 'json',
    rowKey: 'string',
    caption: 'string',
    pageSize: 'number',
    pageSizes: 'json',
    selectable: 'boolean',
    search: 'string',
    filters: 'boolean',
    columnsMenu: 'boolean',
    actions: 'json',
    bulkActions: 'json',
    sort: 'string',
    loading: 'boolean',
    emptyTitle: 'string',
    emptyDescription: 'string',
    locale: 'string',
    density: 'string',
    striped: 'boolean',
    dividers: 'boolean',
    labels: 'json',
    reflow: 'string',
    reflowAt: 'number',
    rowActions: 'json',
    reorderable: 'boolean',
  };

  protected create(options: Record<string, unknown>) {
    // search="" (present without text) keeps the field with its default placeholder; search="false" removes it.
    const raw = this.getAttribute('search');
    const search = raw === null || raw === '' ? true : raw === 'false' ? false : raw;
    // sort="key" or "key:desc".
    const [key, direction] = String(options.sort ?? '').split(':');
    const sort = key ? { key, direction: direction === 'desc' ? ('desc' as const) : ('asc' as const) } : null;
    return createDataTable<DataRow>(this, { ...options, search, sort } as Parameters<typeof createDataTable>[1]);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'rows') {
      try {
        this.instance.setRows(JSON.parse(next ?? '[]') as DataRow[]);
      } catch {
        // Malformed JSON: keep the current rows.
      }
    } else if (name === 'loading') this.instance.setLoading(next !== null && next !== 'false');
    else if (name === 'reflow') this.instance.setReflow((next ?? 'auto') as DataTableReflow);
    else if (name === 'reflow-at') this.instance.setReflowAt(next === null || !Number.isFinite(Number(next)) ? null : Number(next));
    else if (name === 'density') this.instance.setDensity((next ?? 'regular') as DataTableDensity);
    else if (name === 'striped') this.instance.setStriped(next !== null && next !== 'false');
    else if (name === 'dividers') this.instance.setDividers(next !== 'false');
    else if (name === 'labels') {
      try {
        this.instance.setLabels(next === null ? {} : (JSON.parse(next) as DataTableLabels));
      } catch {
        // Malformed JSON: keep the current texts.
      }
    } else super.attributeChangedCallback(name, previous, next);
  }
}

export const defineDataTable = () => defineElement('mk-data-table', MkDataTableElement);
