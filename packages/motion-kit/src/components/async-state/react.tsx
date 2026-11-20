'use client';
import { forwardRef, useImperativeHandle, useRef, type HTMLAttributes, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createAsyncState, type AsyncStateInstance, type AsyncStateName, type AsyncStateOptions } from './engine';

export interface AsyncStateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>, AsyncStateOptions {
  /** The content (the `ready` state). */
  children?: ReactNode;
  /** Your own loading, error and empty panels; without them the kit's skeleton and empty-state are built. */
  loading?: ReactNode;
  error?: ReactNode;
  empty?: ReactNode;
}

/** What `ref` gives: the instance's methods (they stay valid when the engine is rebuilt) and the root element. */
export interface AsyncStateHandle extends Pick<AsyncStateInstance, 'state' | 'setState' | 'run'> {
  readonly element: HTMLDivElement | null;
}

/**
 * <AsyncState ref={box} state={status}>{list}</AsyncState> for a state you hold, or box.current.run(fetchList(), { isEmpty })
 * to let it walk loading → ready | empty | error. `loading`, `error` and `empty` swap the kit's panels for yours.
 */
export const AsyncState = forwardRef<AsyncStateHandle, AsyncStateProps>(function AsyncState(
  { state, loading, error, empty, children, skeleton, lines, animation, illustration, labels, variant, duration, blur, minLoading, onRetry, onAction, onStateChange, className, ...props },
  forwarded,
) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<AsyncStateInstance | null>(null);
  const retry = useLatest(onRetry);
  const act = useLatest(onAction);
  const change = useLatest(onStateChange);
  const labelsKey = JSON.stringify(labels ?? {});
  const latest = useRef({ state, labels, variant, duration, minLoading, blur });
  latest.current = { state, labels, variant, duration, minLoading, blur };
  const known = useRef<AsyncStateName>(state ?? 'ready');
  const hasLoading = loading !== undefined && loading !== null;
  const hasError = error !== undefined && error !== null;
  const hasEmpty = empty !== undefined && empty !== null;

  useImperativeHandle(
    forwarded,
    () => ({
      get state() {
        return instance.current?.state ?? 'ready';
      },
      setState: (next, detail) => instance.current?.setState(next, detail),
      run: (work, options) => instance.current?.run(work, options) ?? Promise.resolve({ ok: false, state: 'ready' as AsyncStateName }),
      get element() {
        return ref.current;
      },
    }),
    [],
  );

  useIsomorphicLayoutEffect(() => {
    const now = latest.current;
    const created = createAsyncState(ref.current, {
      ...now,
      state: now.state ?? known.current,
      skeleton,
      lines,
      animation,
      illustration,
      onRetry: () => retry.current?.(),
      onAction: (id, event) => act.current?.(id, event),
      onStateChange: (next, previous) => {
        known.current = next;
        change.current?.(next, previous);
      },
    });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // State, labels, variant, duration, blur and minLoading update in place below; panels are read when the engine starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skeleton, lines, animation, illustration, hasLoading, hasError, hasEmpty]);

  const first = useRef(true);
  useIsomorphicLayoutEffect(() => {
    if (!first.current && state && instance.current && instance.current.state !== state) instance.current.setState(state);
  }, [state]);
  useIsomorphicLayoutEffect(() => {
    if (!first.current) instance.current?.setLabels(latest.current.labels ?? {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [labelsKey]);
  useIsomorphicLayoutEffect(() => {
    if (!first.current) instance.current?.setVariant(variant ?? 'plain');
  }, [variant]);
  useIsomorphicLayoutEffect(() => {
    if (!first.current) instance.current?.setDuration(duration ?? 0.3);
  }, [duration]);
  useIsomorphicLayoutEffect(() => {
    if (!first.current) instance.current?.setMinLoading(minLoading ?? 0);
  }, [minLoading]);
  useIsomorphicLayoutEffect(() => {
    if (!first.current) instance.current?.setBlur(blur ?? 8);
  }, [blur]);
  useIsomorphicLayoutEffect(() => {
    first.current = false;
  }, []);

  return (
    <div {...props} ref={ref} className={['mk-async-state', className].filter(Boolean).join(' ')} data-mk-ssr-state={state ?? 'ready'}>
      {hasLoading ? <div data-mk-panel="loading">{loading}</div> : null}
      {hasError ? <div data-mk-panel="error">{error}</div> : null}
      {hasEmpty ? <div data-mk-panel="empty">{empty}</div> : null}
      <div data-mk-panel="ready">{children}</div>
    </div>
  );
});
