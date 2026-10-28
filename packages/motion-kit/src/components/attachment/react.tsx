'use client';
import { useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createAttachment, type AttachmentFile, type AttachmentInstance, type AttachmentOptions, type AttachmentStatus } from './engine';

export interface AttachmentUpload {
  progress: number;
  status?: AttachmentStatus;
}

export interface AttachmentProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>, AttachmentOptions {
  /** Upload state by file id, reported by the app (from onFiles ids). */
  uploads?: Record<string, AttachmentUpload>;
  /** Receives the live instance (addFiles, remove, setProgress…). */
  instanceRef?: MutableRefObject<AttachmentInstance | null>;
}

/**
 * <Attachment multiple accept="image/*,.pdf" maxSize={5_000_000} onFiles={upload} uploads={progressById} />.
 * The engine draws the chooser and cards; picked files survive rerenders and option changes.
 */
export function Attachment({ accept, multiple, maxFiles, maxSize, disabled, name, initialFiles, hint, labels, onFiles, onRemove, onReject, uploads, instanceRef, className, ...props }: AttachmentProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<AttachmentInstance | null>(null);
  const kept = useRef<AttachmentFile[] | undefined>(undefined);
  const files = useLatest(onFiles);
  const removed = useLatest(onRemove);
  const rejected = useLatest(onReject);
  const latestUploads = useLatest(uploads);
  const seed = useLatest(initialFiles);
  const labelKey = JSON.stringify(labels ?? {});
  useIsomorphicLayoutEffect(() => {
    const created = createAttachment(ref.current, {
      accept,
      multiple,
      maxFiles,
      maxSize,
      disabled,
      name,
      hint,
      labels,
      initialFiles: kept.current ?? seed.current,
      onFiles: (added, all) => files.current?.(added, all),
      onRemove: (file, all) => removed.current?.(file, all),
      onReject: (list) => rejected.current?.(list),
    });
    for (const [id, upload] of Object.entries(latestUploads.current ?? {})) created.setProgress(id, upload.progress, upload.status);
    instance.current = created;
    if (instanceRef) instanceRef.current = created;
    return () => {
      kept.current = created.files;
      created.destroy();
      instance.current = null;
      if (instanceRef) instanceRef.current = null;
    };
    // labels are compared by content (labelKey); callbacks are read through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accept, multiple, maxFiles, maxSize, disabled, name, hint, labelKey]);
  const uploadKey = JSON.stringify(uploads ?? {});
  useIsomorphicLayoutEffect(() => {
    for (const [id, upload] of Object.entries(uploads ?? {})) instance.current?.setProgress(id, upload.progress, upload.status);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uploadKey]);
  return <div {...props} ref={ref} className={['mk-attachment', className].filter(Boolean).join(' ')} />;
}
