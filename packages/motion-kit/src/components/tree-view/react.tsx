'use client';
import { forwardRef, useImperativeHandle, useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createTreeView, type TreeNode, type TreeViewInstance, type TreeViewOptions } from './engine';

export interface TreeViewProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect' | 'children' | 'draggable'>, Omit<TreeViewOptions, 'nodes'> {
  nodes: TreeNode[];
}

export type TreeViewHandle = Pick<TreeViewInstance, 'expand' | 'collapse' | 'expandAll' | 'collapseAll' | 'reveal' | 'filter'>;

/** <TreeView nodes={tree} checkable checked={ids} onCheck={setIds} search />. */
export const TreeView = forwardRef<TreeViewHandle, TreeViewProps>(function TreeView(
  { nodes, checkable, checked, expanded, selected, search, label, loadChildren, renderLabel, searchText, icons, draggable, onSelect, onCheck, onExpand, onMove, className, ...props },
  handle,
) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<TreeViewInstance | null>(null);
  const select = useLatest(onSelect);
  const check = useLatest(onCheck);
  const expand = useLatest(onExpand);
  const load = useLatest(loadChildren);
  const draw = useLatest(renderLabel);
  const text = useLatest(searchText);
  const moved = useLatest(onMove);
  useImperativeHandle(
    handle,
    () => ({
      expand: (id, animate) => instance.current?.expand(id, animate),
      collapse: (id, animate) => instance.current?.collapse(id, animate),
      expandAll: () => instance.current?.expandAll(),
      collapseAll: () => instance.current?.collapseAll(),
      reveal: (id) => instance.current?.reveal(id),
      filter: (query) => instance.current?.filter(query),
    }),
    [],
  );
  const nodesKey = JSON.stringify(nodes);
  useIsomorphicLayoutEffect(() => {
    const created = createTreeView(ref.current, {
      nodes: JSON.parse(nodesKey) as TreeNode[],
      checkable,
      checked,
      expanded,
      selected,
      search,
      label,
      loadChildren: loadChildren ? (node) => load.current?.(node) ?? [] : undefined,
      renderLabel: renderLabel ? (node, element, query) => draw.current?.(node, element, query) : undefined,
      searchText: searchText ? (node) => text.current?.(node) ?? node.label : undefined,
      onSelect: (node) => select.current?.(node),
      onCheck: (ids) => check.current?.(ids),
      onExpand: (node, open) => expand.current?.(node, open),
      icons,
      draggable,
      onMove: (node, into) => moved.current?.(node, into),
    });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkable, String(search), label, Boolean(loadChildren), Boolean(renderLabel), Boolean(searchText), icons, draggable]);
  const first = useRef(true);
  useIsomorphicLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    instance.current?.setNodes(JSON.parse(nodesKey) as TreeNode[]);
  }, [nodesKey]);
  const checkedKey = JSON.stringify(checked ?? null);
  useIsomorphicLayoutEffect(() => {
    if (checked && instance.current && JSON.stringify([...instance.current.checked].sort()) !== JSON.stringify([...checked].sort())) instance.current.setChecked(checked);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkedKey]);
  useIsomorphicLayoutEffect(() => {
    if (selected !== undefined && instance.current && instance.current.selected !== selected) instance.current.select(selected);
  }, [selected]);
  return <div {...props} ref={ref} className={['mk-tree-view', className].filter(Boolean).join(' ')} />;
});
