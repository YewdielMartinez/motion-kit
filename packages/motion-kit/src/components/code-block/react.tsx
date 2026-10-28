'use client';
import { Fragment, useMemo, useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createCodeBlock, flowLines, type CodeBlockInstance, type CodeBlockOptions } from './engine';
import { languageFamily, tokenLines, tokenize } from './highlight';

/** `onCopy` is the copy result (not the DOM clipboard event). */
export interface CodeBlockProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'title' | 'onCopy'>, Omit<CodeBlockOptions, 'code'> {
  code: string;
}

/**
 * <CodeBlock code={source} language="ts" title="main.ts" lineNumbers />.
 * React renders the highlighted lines (text only); the engine copies the current text and owns the feedback.
 */
export function CodeBlock({ code, language, title, lineNumbers, highlight, highlightLines, copyLabel = 'Copiar', copiedLabel, errorLabel, onCopy, className, ...props }: CodeBlockProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<CodeBlockInstance | null>(null);
  const copied = useLatest(onCopy);
  const latest = useLatest(code);
  useIsomorphicLayoutEffect(() => {
    const created = createCodeBlock(ref.current, { copyLabel, copiedLabel, errorLabel, onCopy: (ok) => copied.current?.(ok) });
    // The engine copies the exact string, not the rendered DOM.
    created.setCode(latest.current);
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
  }, [copyLabel, copiedLabel, errorLabel]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setCode(code);
  }, [code]);
  // New code flows in line by line (not on the first render).
  const first = useRef(true);
  useIsomorphicLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const animation = flowLines(ref.current?.querySelector('code') ?? null);
    return () => {
      animation?.progress(1).kill();
    };
  }, [code, language]);
  const colour = highlight ?? languageFamily(language) !== 'plain';
  const lines = useMemo(() => tokenLines(tokenize(code, colour ? language : undefined)), [code, language, colour]);
  // A final newline ends the last line; it does not open an empty one.
  const trailing = lines.length > 1 && !lines[lines.length - 1]!.length;
  const shown = trailing ? lines.slice(0, -1) : lines;
  const marked = new Set(highlightLines ?? []);
  return (
    <div {...props} ref={ref} className={['mk-code-block', className].filter(Boolean).join(' ')} data-mk-language={language} data-mk-line-numbers={lineNumbers ? '' : undefined}>
      <div data-mk-code-header="">
        <span data-mk-code-dots="" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span data-mk-code-title="">{title}</span>
        {language && <span data-mk-code-language="">{language}</span>}
        <button type="button" data-mk-code-copy="">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <rect x="9" y="9" width="11" height="11" rx="2.5" />
            <path d="M5 15V6a2 2 0 0 1 2-2h8" />
          </svg>
          <span data-mk-code-copy-text="">{copyLabel}</span>
        </button>
      </div>
      <pre tabIndex={0}>
        <code>
          {shown.map((line, i) => (
            <Fragment key={i}>
              {i ? '\n' : null}
              <span data-mk-code-line="" data-mk-highlight={marked.has(i + 1) ? '' : undefined}>
                {line.map((token, k) =>
                  token.type === 'plain' ? (
                    <Fragment key={k}>{token.text}</Fragment>
                  ) : (
                    <span key={k} data-mk-token={token.type}>
                      {token.text}
                    </span>
                  ),
                )}
              </span>
            </Fragment>
          ))}
          {trailing ? '\n' : null}
        </code>
      </pre>
      <span data-mk-code-status="" className="mk-sr-only" role="status" />
    </div>
  );
}
