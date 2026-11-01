'use client';
import { useReducer, useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createSignaturePad, type SignatureData, type SignaturePadInstance, type SignaturePadOptions } from './engine';

export interface SignaturePadProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children' | 'dangerouslySetInnerHTML' | 'defaultValue'>, Omit<SignaturePadOptions, 'data'> {
  /** Controlled data. Accept edits through onChange; rejected edits are restored after rendering. */
  value?: SignatureData;
  defaultValue?: SignatureData;
  instanceRef?: MutableRefObject<SignaturePadInstance | null>;
}

/** <SignaturePad value={signature} onChange={setSignature} name="signature" />. */
export function SignaturePad({ value, defaultValue, label, hint, placeholder, color, width, disabled, readOnly, toolbar, name, historyLimit, onChange, instanceRef, className, ...props }: SignaturePadProps) {
  // JavaScript callers can still supply these props; the engine owns all child nodes.
  const { children: _children, dangerouslySetInnerHTML: _html, ...rootProps } = props as HTMLAttributes<HTMLDivElement>;
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<SignaturePadInstance | null>(null);
  const edited = useRef(value ?? defaultValue);
  const current = useLatest(value);
  const change = useLatest(onChange);
  const [, refresh] = useReducer((revision: number) => revision + 1, 0);
  useIsomorphicLayoutEffect(() => {
    const created = createSignaturePad(ref.current, {
      data: current.current ?? edited.current,
      label, hint, placeholder, color, width, disabled, readOnly, toolbar, name, historyLimit,
      onChange: (data, detail) => {
        edited.current = data;
        change.current?.(data, detail);
        // A render also reconciles an unchanged controlled prop when the owner rejects an edit.
        if (current.current !== undefined) refresh();
      },
    });
    instance.current = created;
    return () => {
      edited.current = created.exportData();
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label, hint, placeholder, color, width, toolbar, name, historyLimit]);
  useIsomorphicLayoutEffect(() => {
    const created = instance.current;
    if (!created) return;
    created.setDisabled(Boolean(disabled));
    created.setReadOnly(Boolean(readOnly));
  }, [disabled, readOnly]);
  useIsomorphicLayoutEffect(() => {
    if (value !== undefined) instance.current?.importData(value, false);
  });
  useIsomorphicLayoutEffect(() => {
    if (instanceRef) instanceRef.current = instance.current;
    return () => { if (instanceRef) instanceRef.current = null; };
  }, [instanceRef, label, hint, placeholder, color, width, toolbar, name, historyLimit]);
  return <div {...rootProps} ref={ref} className={['mk-signature-pad', className].filter(Boolean).join(' ')} />;
}
