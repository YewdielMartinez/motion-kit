'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createTagInput, type TagInputInstance, type TagInputOptions } from './engine';

export interface TagInputProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>, TagInputOptions {
  /** Controlled tags; without it the field keeps its own (defaultValue). */
  value?: string[];
  defaultValue?: string[];
}

/** <TagInput value={tags} onChange={setTags} suggestions={known} max={8} size="sm" />. */
export function TagInput({ value, defaultValue, suggestions, placeholder, label, name, max, restrict, allowDuplicates, validate, transform, disabled, size, variant, labels, onChange, className, ...props }: TagInputProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<TagInputInstance | null>(null);
  const change = useLatest(onChange);
  const check = useLatest(validate);
  const shape = useLatest(transform);
  const start = useRef(value ?? defaultValue ?? []);
  const labelsKey = JSON.stringify(labels ?? null);
  const latest = useRef({ labels, size, variant });
  latest.current = { labels, size, variant };
  useIsomorphicLayoutEffect(() => {
    const now = latest.current;
    const created = createTagInput(ref.current, {
      value: value ?? start.current,
      suggestions,
      placeholder,
      label,
      name,
      max,
      restrict,
      allowDuplicates,
      disabled,
      size: now.size,
      variant: now.variant,
      labels: now.labels,
      validate: validate ? (tag, tags) => check.current?.(tag, tags) : undefined,
      transform: transform ? (tag) => shape.current?.(tag) ?? tag : undefined,
      onChange: (next) => change.current?.(next),
    });
    instance.current = created;
    return () => {
      start.current = created.value;
      created.destroy();
      instance.current = null;
    };
    // Size, variant and labels update in place below; only these rebuild the field.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeholder, label, name, max, restrict, allowDuplicates, disabled, Boolean(validate), Boolean(transform)]);
  const suggestionsKey = JSON.stringify(suggestions ?? null);
  useIsomorphicLayoutEffect(() => {
    if (suggestions) instance.current?.setSuggestions(suggestions);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [suggestionsKey]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setSize(size ?? 'md');
  }, [size]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setVariant(variant ?? 'filled');
  }, [variant]);
  const builtLabels = useRef(labelsKey);
  useIsomorphicLayoutEffect(() => {
    if (builtLabels.current === labelsKey) return;
    builtLabels.current = labelsKey;
    instance.current?.setLabels(latest.current.labels ?? {});
  }, [labelsKey]);
  const valueKey = JSON.stringify(value ?? null);
  useIsomorphicLayoutEffect(() => {
    if (value && instance.current && JSON.stringify(instance.current.value) !== valueKey) instance.current.setValue(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valueKey]);
  return <div {...props} ref={ref} className={['mk-tag-input', className].filter(Boolean).join(' ')} />;
}
