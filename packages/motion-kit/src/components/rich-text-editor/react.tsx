'use client';

import { useRef, type CSSProperties, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect } from '../../react/use-recipe';
import { createRichTextEditor, type RichTextEditorOptions } from './engine';

export interface RichTextEditorProps extends RichTextEditorOptions {
  className?: string;
  style?: CSSProperties;
  unstyled?: boolean;
  children?: ReactNode;
}

export function RichTextEditor({ className, style, unstyled, children, ...options }: RichTextEditorProps) {
  const ref = useRef<HTMLDivElement>(null);
  useIsomorphicLayoutEffect(() => {
    const instance = createRichTextEditor(ref.current, options);
    return () => instance.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const classes = [unstyled ? null : 'mk-rich-text-editor', className].filter(Boolean).join(' ');
  return (
    <div ref={ref} className={classes || undefined} style={style}>
      {children}
    </div>
  );
}
