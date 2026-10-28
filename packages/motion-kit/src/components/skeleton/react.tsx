'use client';
import { useRef, type HTMLAttributes, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect } from '../../react/use-recipe';
import { createSkeleton, skeletonBones, type SkeletonInstance, type SkeletonOptions } from './engine';

export interface SkeletonProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>, SkeletonOptions {
  /** The real content, shown when loading ends. */
  children?: ReactNode;
  /** Custom placeholder instead of the shape's bones. */
  placeholder?: ReactNode;
}

/**
 * <Skeleton loading={pending} shape="card" label="Cargando perfil"><ProfileCard /></Skeleton>.
 * React owns placeholder and content; the engine only toggles hidden and the busy state.
 */
export function Skeleton({ loading = true, animation, shape = 'text', lines, label, placeholder, children, className, ...props }: SkeletonProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<SkeletonInstance | null>(null);
  const current = useRef(loading);
  current.current = loading;
  useIsomorphicLayoutEffect(() => {
    const created = createSkeleton(ref.current, { loading: current.current, animation, shape, lines, label });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
  }, [animation, shape, lines, label]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setLoading(loading);
  }, [loading]);
  return (
    <div {...props} ref={ref} className={['mk-skeleton', className].filter(Boolean).join(' ')} data-mk-ssr-loading={loading ? '' : undefined}>
      <div data-mk-skeleton-placeholder="" data-mk-shape={shape}>
        {placeholder ?? skeletonBones(shape, lines).map((bone, i) => <span key={i} data-mk-bone={bone} />)}
      </div>
      <div data-mk-skeleton-content="">{children}</div>
    </div>
  );
}
