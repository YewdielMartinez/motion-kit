'use client';
import { forwardRef, useImperativeHandle, useRef, type HTMLAttributes, type ReactElement, type Ref } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import type { DataRow } from '../data-table/engine';
import { createEditableTable, type EditableTableInstance, type EditableTableOptions } from './engine';

export interface EditableTableProps<T extends DataRow> extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children'>, Omit<EditableTableOptions<T>, 'rows'> {
  rows: T[];
}

export type EditableTableHandle<T extends DataRow = DataRow> = Pick<EditableTableInstance<T>, 'edit' | 'setValue' | 'addRow' | 'removeRows' | 'save' | 'discard'>;

/**
 * <EditableTable columns={columns} rows={rows} onSave={async (changes, rows) => { await api.save(changes); setRows(rows); }} />.
 * New `rows` from the app replace the table's (pending edits go with them): hand them back after a save.
 */
function EditableTableInner<T extends DataRow>(
  { columns, rows, rowKey, caption, pageSize, pageSizes, selectable, search, filters, columnsMenu, actions, bulkActions, sort, emptyTitle, emptyDescription, locale, onSave, onChange, newRow, onAction, onBulkAction, onSelectionChange, className, ...props }: EditableTableProps<T>,
  handle: Ref<EditableTableHandle<T>>,
) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<EditableTableInstance<T> | null>(null);
  const shown = useRef(rows);
  const callbacks = useLatest({ onSave, onChange, newRow, onAction, onBulkAction, onSelectionChange });
  useImperativeHandle(
    handle,
    () => ({
      edit: (id, key) => instance.current?.edit(id, key),
      setValue: (id, key, value) => instance.current?.setValue(id, key, value) ?? false,
      addRow: (values) => instance.current?.addRow(values) ?? '',
      removeRows: (ids) => instance.current?.removeRows(ids),
      save: () => instance.current?.save() ?? Promise.resolve(false),
      discard: () => instance.current?.discard(),
    }),
    [],
  );
  const columnsKey = JSON.stringify((columns ?? []).map(({ key, label, type, editable, editor, required, min, max, hidden, options: choices }) => [key, label, type, editable, editor, required, min, max, hidden, choices]));
  const setupKey = JSON.stringify([columnsKey, rowKey, caption, pageSize, pageSizes, selectable, search, filters, columnsMenu, actions, bulkActions, emptyTitle, emptyDescription, locale, Boolean(newRow)]);
  useIsomorphicLayoutEffect(() => {
    const created = createEditableTable<T>(ref.current, {
      columns,
      rows: shown.current,
      rowKey,
      caption,
      pageSize,
      pageSizes,
      selectable,
      search,
      filters,
      columnsMenu,
      actions,
      bulkActions,
      sort,
      emptyTitle,
      emptyDescription,
      locale,
      onSave: (changes, next) => callbacks.current.onSave?.(changes, next),
      onChange: (changes) => callbacks.current.onChange?.(changes),
      newRow: newRow ? () => callbacks.current.newRow?.() ?? {} : undefined,
      onAction: (action, row) => callbacks.current.onAction?.(action, row),
      onBulkAction: (action, chosen) => callbacks.current.onBulkAction?.(action, chosen),
      onSelectionChange: (ids, chosen) => callbacks.current.onSelectionChange?.(ids, chosen),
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
  return <div {...props} ref={ref} className={['mk-data-table', 'mk-editable-table', className].filter(Boolean).join(' ')} />;
}

export const EditableTable = forwardRef(EditableTableInner) as <T extends DataRow>(props: EditableTableProps<T> & { ref?: Ref<EditableTableHandle<T>> }) => ReactElement;
