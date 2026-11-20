'use client';
import { forwardRef, useImperativeHandle, useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createSaveStatus, type SaveState, type SaveStatusInstance, type SaveStatusOptions } from './engine';

export interface SaveStatusProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>, SaveStatusOptions {}

/** What `ref` gives: the instance's methods (they stay valid when the engine is rebuilt) and the root element. */
export interface SaveStatusHandle extends Pick<SaveStatusInstance, 'state' | 'pending' | 'setState' | 'track' | 'schedule' | 'flush' | 'cancel'> {
  readonly element: HTMLDivElement | null;
}

/**
 * <SaveStatus ref={status} labels={{ saved: 'Guardado' }} /> then status.current.schedule(save) on every edit,
 * or <SaveStatus state={saving ? 'saving' : 'saved'} onRetry={save} />.
 */
export const SaveStatus = forwardRef<SaveStatusHandle, SaveStatusProps>(function SaveStatus(
  { state, size, variant, labels, savedAt, showTime, locale, minSaving, delay, onRetry, onStateChange, className, ...props },
  forwarded,
) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<SaveStatusInstance | null>(null);
  const retry = useLatest(onRetry);
  const change = useLatest(onStateChange);
  const labelsKey = JSON.stringify(labels ?? {});
  const savedKey = savedAt === undefined ? '' : String(savedAt instanceof Date ? savedAt.getTime() : savedAt);
  // Everything that can change live is read from here: the engine is built once.
  const latest = useRef({ state, size, variant, labels, savedAt, showTime, locale, minSaving, delay });
  latest.current = { state, size, variant, labels, savedAt, showTime, locale, minSaving, delay };
  const known = useRef<SaveState>(state ?? 'idle');

  useImperativeHandle(
    forwarded,
    () => ({
      get state() {
        return instance.current?.state ?? 'idle';
      },
      get pending() {
        return instance.current?.pending ?? false;
      },
      setState: (next, detail) => instance.current?.setState(next, detail),
      track: (work) => instance.current?.track(work) ?? Promise.resolve(false),
      schedule: (work, wait) => instance.current?.schedule(work, wait),
      flush: () => instance.current?.flush() ?? Promise.resolve(true),
      cancel: () => instance.current?.cancel(),
      get element() {
        return ref.current;
      },
    }),
    [],
  );

  useIsomorphicLayoutEffect(() => {
    const now = latest.current;
    const created = createSaveStatus(ref.current, {
      ...now,
      state: now.state ?? known.current,
      onRetry: () => retry.current?.(),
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
    // Every option updates in place below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const first = useRef(true);
  useIsomorphicLayoutEffect(() => {
    if (first.current) return;
    if (state && instance.current && instance.current.state !== state) instance.current.setState(state, { at: latest.current.savedAt });
    else if (state === 'saved' && savedKey) instance.current?.setState('saved', { at: latest.current.savedAt });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, savedKey]);
  useIsomorphicLayoutEffect(() => {
    if (!first.current) instance.current?.setSize(size ?? 'md');
  }, [size]);
  useIsomorphicLayoutEffect(() => {
    if (!first.current) instance.current?.setVariant(variant ?? 'pill');
  }, [variant]);
  useIsomorphicLayoutEffect(() => {
    if (!first.current) instance.current?.setLabels(latest.current.labels ?? {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [labelsKey]);
  useIsomorphicLayoutEffect(() => {
    if (!first.current) instance.current?.setShowTime(showTime !== false);
  }, [showTime]);
  useIsomorphicLayoutEffect(() => {
    if (!first.current) instance.current?.setLocale(locale ?? 'es');
  }, [locale]);
  useIsomorphicLayoutEffect(() => {
    if (!first.current) instance.current?.setMinSaving(minSaving ?? 400);
  }, [minSaving]);
  useIsomorphicLayoutEffect(() => {
    if (!first.current) instance.current?.setDelay(delay ?? 800);
  }, [delay]);
  useIsomorphicLayoutEffect(() => {
    first.current = false;
  }, []);

  return <div {...props} ref={ref} className={['mk-save-status', className].filter(Boolean).join(' ')} />;
});
