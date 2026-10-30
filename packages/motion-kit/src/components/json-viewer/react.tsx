'use client';
import { forwardRef, useImperativeHandle, useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createJsonViewer, type JsonViewerInstance, type JsonViewerOptions } from './engine';

export interface JsonViewerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect' | 'onCopy' | 'children'>, JsonViewerOptions {}

export type JsonViewerHandle = Pick<JsonViewerInstance, 'expandAll' | 'collapseAll' | 'reveal' | 'filter' | 'copy'>;

/** <JsonViewer data={response} expandDepth={2} search />. New data keeps what was open and flashes what changed. */
export const JsonViewer = forwardRef<JsonViewerHandle, JsonViewerProps>(function JsonViewer(
  { data, expandDepth, rootName, search, toolbar, sortKeys, label, onSelect, onCopy, className, ...props },
  handle,
) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<JsonViewerInstance | null>(null);
  const select = useLatest(onSelect);
  const copied = useLatest(onCopy);
  const shown = useRef(data);
  useImperativeHandle(
    handle,
    () => ({
      expandAll: () => instance.current?.expandAll(),
      collapseAll: () => instance.current?.collapseAll(),
      reveal: (path) => instance.current?.reveal(path),
      filter: (query) => instance.current?.filter(query),
      copy: (path) => instance.current?.copy(path) ?? Promise.resolve(false),
    }),
    [],
  );
  useIsomorphicLayoutEffect(() => {
    const created = createJsonViewer(ref.current, {
      data: shown.current,
      expandDepth,
      rootName,
      search,
      toolbar,
      sortKeys,
      label,
      onSelect: (path, value) => select.current?.(path, value),
      onCopy: (text, path) => copied.current?.(text, path),
    });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expandDepth, rootName, String(search), toolbar, sortKeys, label]);
  useIsomorphicLayoutEffect(() => {
    if (shown.current === data) return;
    shown.current = data;
    instance.current?.setData(data);
  }, [data]);
  return <div {...props} ref={ref} className={['mk-json-viewer', className].filter(Boolean).join(' ')} />;
});
