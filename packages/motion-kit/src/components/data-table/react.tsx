'use client';
import { forwardRef, useImperativeHandle, useRef, type HTMLAttributes, type ReactElement, type Ref } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createDataTable, type DataRow, type DataTableInstance, type DataTableOptions } from './engine';

export interface DataTableProps<T extends DataRow> extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>, Omit<DataTableOptions<T>, 'rows'> {
  rows: T[];
}

export type DataTableHandle<T extends DataRow = DataRow> = Pick<
  DataTableInstance<T>,
  'sortBy' | 'setPage' | 'setPageSize' | 'setQuery' | 'setFilter' | 'setColumnVisible' | 'select' | 'removeRows' | 'updateRow'
>;

/**
 * <DataTable columns={columns} rows={rows} selectable actions={[…]} onAction={(id, row) => …} />.
 * New rows go in place (sorting, filters and selection stay); cells are text (`format`) or drawn by `render`.
 */
function DataTableInner<T extends DataRow>(
  {
    columns, rows, rowKey, caption, pageSize, pageSizes, selectable, search, filters, filter, columnsMenu, actions, bulkActions, sort, loading, emptyTitle, emptyDescription, locale, density, striped, dividers, labels, reflow, reflowAt, rowActions, reorderable,
    onSortChange, onSelectionChange, onAction, onBulkAction, onPageChange, onFilterChange, onRender, onReorder, className, ...props
  }: DataTableProps<T>,
  handle: Ref<DataTableHandle<T>>,
) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<DataTableInstance<T> | null>(null);
  const shown = useRef(rows);
  const callbacks = useLatest({ onSortChange, onSelectionChange, onAction, onBulkAction, onPageChange, onFilterChange, onRender, onReorder });
  useImperativeHandle(
    handle,
    () => ({
      sortBy: (key, direction) => instance.current?.sortBy(key, direction),
      setPage: (page) => instance.current?.setPage(page),
      setPageSize: (size) => instance.current?.setPageSize(size),
      setQuery: (query) => instance.current?.setQuery(query),
      setFilter: (next) => instance.current?.setFilter(next),
      setColumnVisible: (key, visible) => instance.current?.setColumnVisible(key, visible),
      select: (ids) => instance.current?.select(ids),
      removeRows: (ids) => instance.current?.removeRows(ids),
      updateRow: (id, patch) => instance.current?.updateRow(id, patch),
    }),
    [],
  );
  // Columns are compared by what they show (functions in them do not restart the table).
  const columnsKey = JSON.stringify((columns ?? []).map(({ key, label, type, hidden, sortable, filterable, align, width, options: choices }) => [key, label, type, hidden, sortable, filterable, align, width, choices]));
  // Looks and texts update in place: the table keeps its sort, page and selection.
  const labelsKey = JSON.stringify(labels ?? {});
  const setupKey = JSON.stringify([columnsKey, rowKey, caption, pageSize, pageSizes, selectable, search, filters, columnsMenu, actions, bulkActions, emptyTitle, emptyDescription, locale, rowActions, reorderable]);
  useIsomorphicLayoutEffect(() => {
    const created = createDataTable<T>(ref.current, {
      columns,
      rows: shown.current,
      rowKey,
      caption,
      pageSize,
      pageSizes,
      selectable,
      search,
      filters,
      filter,
      columnsMenu,
      actions,
      bulkActions,
      sort,
      loading,
      emptyTitle,
      emptyDescription,
      locale,
      density,
      reflow,
      reflowAt,
      rowActions,
      reorderable,
      striped,
      dividers,
      labels,
      onSortChange: (next) => callbacks.current.onSortChange?.(next),
      onSelectionChange: (ids, chosen) => callbacks.current.onSelectionChange?.(ids, chosen),
      onAction: (action, row) => callbacks.current.onAction?.(action, row),
      onBulkAction: (action, chosen) => callbacks.current.onBulkAction?.(action, chosen),
      onPageChange: (page) => callbacks.current.onPageChange?.(page),
      onFilterChange: (next, query) => callbacks.current.onFilterChange?.(next, query),
      onRender: (body) => callbacks.current.onRender?.(body),
      onReorder: (detail) => callbacks.current.onReorder?.(detail),
    });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setupKey]);
  useIsomorphicLayoutEffect(() => {
    if (shown.current === rows) return;
    shown.current = rows;
    instance.current?.setRows(rows);
  }, [rows]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setLoading(Boolean(loading));
  }, [loading]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setDensity(density ?? 'regular');
  }, [density]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setReflow(reflow ?? 'auto');
  }, [reflow]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setReflowAt(reflowAt ?? null);
  }, [reflowAt]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setStriped(Boolean(striped));
  }, [striped]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setDividers(dividers !== false);
  }, [dividers]);
  const firstLabels = useRef(true);
  useIsomorphicLayoutEffect(() => {
    // The engine starts with the labels it was given; only a later change is written.
    if (firstLabels.current) {
      firstLabels.current = false;
      return;
    }
    instance.current?.setLabels(labels ?? {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [labelsKey]);
  return <div {...props} ref={ref} className={['mk-data-table', className].filter(Boolean).join(' ')} />;
}

export const DataTable = forwardRef(DataTableInner) as <T extends DataRow>(props: DataTableProps<T> & { ref?: Ref<DataTableHandle<T>> }) => ReactElement;
