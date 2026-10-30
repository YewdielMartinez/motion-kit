'use client';
import { forwardRef, useImperativeHandle, useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createFileExplorer, type FileEntry, type FileExplorerInstance, type FileExplorerOptions } from './engine';

export interface FileExplorerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children'>, Omit<FileExplorerOptions, 'files'> {
  files: FileEntry[];
}

export type FileExplorerHandle = Pick<FileExplorerInstance, 'open' | 'up' | 'setView' | 'select' | 'createFolder' | 'rename' | 'remove' | 'move'>;

/**
 * <FileExplorer files={files} onChange={setFiles} onOpen={preview} />. Hand back what onChange gives (or nothing:
 * the explorer keeps its own copy); different files from the app replace the shown ones.
 */
export const FileExplorer = forwardRef<FileExplorerHandle, FileExplorerProps>(function FileExplorer(
  { files, rootLabel, folder, view, tree, readOnly, locale, label, onOpen, onNavigate, onSelectionChange, onViewChange, onChange, className, ...props },
  handle,
) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<FileExplorerInstance | null>(null);
  const open = useLatest(onOpen);
  const navigate = useLatest(onNavigate);
  const select = useLatest(onSelectionChange);
  const switchView = useLatest(onViewChange);
  const change = useLatest(onChange);
  useImperativeHandle(
    handle,
    () => ({
      open: (id) => instance.current?.open(id),
      up: () => instance.current?.up(),
      setView: (next) => instance.current?.setView(next),
      select: (ids) => instance.current?.select(ids),
      createFolder: (name) => instance.current?.createFolder(name) ?? null,
      rename: (id, name) => instance.current?.rename(id, name),
      remove: (ids) => instance.current?.remove(ids),
      move: (ids, to) => instance.current?.move(ids, to),
    }),
    [],
  );
  const filesKey = JSON.stringify(files);
  useIsomorphicLayoutEffect(() => {
    const created = createFileExplorer(ref.current, {
      files: JSON.parse(filesKey) as FileEntry[],
      rootLabel,
      folder,
      view,
      tree,
      readOnly,
      locale,
      label,
      onOpen: (entry) => open.current?.(entry),
      onNavigate: (entry) => navigate.current?.(entry),
      onSelectionChange: (ids) => select.current?.(ids),
      onViewChange: (next) => switchView.current?.(next),
      onChange: (next, detail) => change.current?.(next, detail),
    });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rootLabel, tree, readOnly, locale, label]);
  useIsomorphicLayoutEffect(() => {
    const explorer = instance.current;
    // The echo of a change made in the explorer is already shown.
    if (explorer && JSON.stringify(explorer.files) !== filesKey) explorer.setFiles(JSON.parse(filesKey) as FileEntry[]);
  }, [filesKey]);
  useIsomorphicLayoutEffect(() => {
    if (view && instance.current && instance.current.view !== view) instance.current.setView(view);
  }, [view]);
  useIsomorphicLayoutEffect(() => {
    if (folder && instance.current && instance.current.folder !== folder) instance.current.open(folder);
  }, [folder]);
  return <div {...props} ref={ref} className={['mk-file-explorer', className].filter(Boolean).join(' ')} />;
});
