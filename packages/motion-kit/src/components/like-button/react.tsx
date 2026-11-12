'use client';
import { useRef, type ButtonHTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createLikeButton, type LikeButtonInstance } from './engine';

export interface LikeButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'children'> {
  /** Controlled state; without it the button keeps its own. */
  liked?: boolean;
  defaultLiked?: boolean;
  count?: number;
  label?: string;
  hideCount?: boolean;
  onChange?: (liked: boolean, count: number) => void;
}

/** <LikeButton count={128} onChange={(liked, count) => save(liked)} />. */
export function LikeButton({ liked, defaultLiked, count = 0, label, hideCount, onChange, className, ...props }: LikeButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const instance = useRef<LikeButtonInstance | null>(null);
  const change = useLatest(onChange);
  const start = useRef({ liked: liked ?? defaultLiked ?? false, count });
  const text = useLatest({ label, hideCount });
  // Created once: label and hideCount update in place so a running like animation is never cut.
  useIsomorphicLayoutEffect(() => {
    const created = createLikeButton(ref.current, { ...start.current, ...text.current, onChange: (next, total) => change.current?.(next, total) });
    instance.current = created;
    return () => {
      start.current = { liked: created.liked, count: created.count };
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setLabel(label ?? 'Me gusta');
  }, [label]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setHideCount(Boolean(hideCount));
  }, [hideCount]);
  useIsomorphicLayoutEffect(() => {
    if (liked !== undefined && instance.current && instance.current.liked !== liked) instance.current.setLiked(liked, false);
  }, [liked]);
  useIsomorphicLayoutEffect(() => {
    if (instance.current && instance.current.count !== count) instance.current.setCount(count);
  }, [count]);
  return <button type="button" {...props} ref={ref} className={['mk-like-button', className].filter(Boolean).join(' ')} />;
}
