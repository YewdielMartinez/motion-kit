'use client';
import { forwardRef, useImperativeHandle, useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createRichTextEditor, type RichTextEditorInstance, type RichTextEditorOptions } from './engine';

export interface RichTextEditorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children' | 'defaultValue'>, RichTextEditorOptions {}

export type RichTextEditorHandle = Pick<RichTextEditorInstance, 'focus' | 'exec' | 'setValue'>;

/**
 * <RichTextEditor value={html} onChange={(html) => setHtml(html)} maxLength={500} />.
 * `value` is the first content; later a different value from the app replaces it (the echo of onChange does not).
 */
export const RichTextEditor = forwardRef<RichTextEditorHandle, RichTextEditorProps>(function RichTextEditor(
  { value, placeholder, toolbar, maxLength, counter, name, label, readOnly, markdown, onChange, className, ...props },
  handle,
) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<RichTextEditorInstance | null>(null);
  const change = useLatest(onChange);
  const shown = useRef(value);
  useImperativeHandle(
    handle,
    () => ({
      focus: () => instance.current?.focus(),
      exec: (command, argument) => instance.current?.exec(command, argument),
      setValue: (html) => instance.current?.setValue(html),
    }),
    [],
  );
  useIsomorphicLayoutEffect(() => {
    const created = createRichTextEditor(ref.current, {
      value: shown.current,
      placeholder,
      toolbar,
      maxLength,
      counter,
      name,
      label,
      readOnly,
      markdown,
      onChange: (html, text) => {
        shown.current = html;
        change.current?.(html, text);
      },
    });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeholder, String(toolbar), maxLength, String(counter), name, label, readOnly, markdown]);
  useIsomorphicLayoutEffect(() => {
    if (value === undefined || value === shown.current) return;
    shown.current = value;
    instance.current?.setValue(value);
  }, [value]);
  return <div {...props} ref={ref} className={['mk-rich-text-editor', className].filter(Boolean).join(' ')} />;
});
