'use client';

import { useRef, type CSSProperties, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect } from '../../react/use-recipe';
import { createFileExplorer, type FileExplorerOptions } from './engine';

export interface FileExplorerProps extends FileExplorerOptions {
  className?: string;
  style?: CSSProperties;
  unstyled?: boolean;
  children?: ReactNode;
}

export function FileExplorer({ className, style, unstyled, children, ...options }: FileExplorerProps) {
  const ref = useRef<HTMLDivElement>(null);
  useIsomorphicLayoutEffect(() => {
    const instance = createFileExplorer(ref.current, options);
    return () => instance.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const classes = [unstyled ? null : 'mk-file-explorer', className].filter(Boolean).join(' ');
  return (
    <div ref={ref} className={classes || undefined} style={style}>
      {children}
    </div>
  );
}
