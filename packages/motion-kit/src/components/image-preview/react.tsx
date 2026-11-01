'use client';
import { useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createImagePreview, type ImagePreviewInstance, type ImagePreviewOptions } from './engine';

export interface PreviewImage {
  src: string;
  /** Smaller image for the thumbnail (default: src). */
  thumb?: string;
  alt: string;
  caption?: string;
}

export interface ImagePreviewProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'>, ImagePreviewOptions {
  images: PreviewImage[];
  instanceRef?: MutableRefObject<ImagePreviewInstance | null>;
}

/** <ImagePreview images={[{ src, thumb, alt, caption }]} />: a grid of thumbnails that open a viewer. */
export function ImagePreview({ images, labels, loop, strip, onChange, onOpenChange, instanceRef, className, ...props }: ImagePreviewProps) {
  const ref = useRef<HTMLDivElement>(null);
  const change = useLatest(onChange);
  const openChange = useLatest(onOpenChange);
  const key = JSON.stringify(labels ?? {});
  useIsomorphicLayoutEffect(() => {
    const created = createImagePreview(ref.current, { labels, loop, strip, onChange: (i) => change.current?.(i), onOpenChange: (open) => openChange.current?.(open) });
    if (instanceRef) instanceRef.current = created;
    return () => {
      created.destroy();
      if (instanceRef) instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, loop, strip]);
  return (
    <div {...props} ref={ref} className={['mk-image-preview', className].filter(Boolean).join(' ')}>
      {images.map((image, i) => (
        <button key={`${image.src}-${i}`} type="button" data-mk-image="" data-mk-src={image.src} data-mk-caption={image.caption} aria-label={`Ver ${image.alt}`}>
          <img src={image.thumb ?? image.src} alt={image.alt} loading="lazy" decoding="async" />
        </button>
      ))}
    </div>
  );
}
