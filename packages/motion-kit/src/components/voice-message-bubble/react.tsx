'use client';
import { useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect } from '../../react/use-recipe';
import { createVoiceMessageBubble, type VoiceMessageBubbleInstance, type VoiceMessageBubbleOptions } from './engine';

export interface VoiceMessageBubbleProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onPlay' | 'onPause' | 'onEnded' | 'onError' | 'onTimeUpdate' | 'children' | 'dangerouslySetInnerHTML'>, VoiceMessageBubbleOptions {
  instanceRef?: MutableRefObject<VoiceMessageBubbleInstance | null>;
}
export function VoiceMessageBubble({ src, peaks, label, disabled, playbackRates, onStateChange, onTimeUpdate, onPlay, onPause, onEnded, onError, direction, author, timestamp, dateTime, status, instanceRef, className, ...props }: VoiceMessageBubbleProps) {
  // React must never reconcile descendants owned by the composed player engine.
  const { children: _children, dangerouslySetInnerHTML: _html, ...rootProps } = props as HTMLAttributes<HTMLDivElement>;
  const root = useRef<HTMLDivElement>(null);
  const instance = useRef<VoiceMessageBubbleInstance | null>(null);
  useIsomorphicLayoutEffect(() => {
    const created = createVoiceMessageBubble(root.current);
    instance.current = created;
    return () => { created.destroy(); instance.current = null; };
  }, []);
  useIsomorphicLayoutEffect(() => {
    instance.current?.update({ src, peaks, label, disabled, playbackRates, onStateChange, onTimeUpdate, onPlay, onPause, onEnded, onError, direction, author, timestamp, dateTime, status });
  });
  useIsomorphicLayoutEffect(() => {
    if (instanceRef) instanceRef.current = instance.current;
    return () => { if (instanceRef) instanceRef.current = null; };
  }, [instanceRef]);
  return <div {...rootProps} ref={root} className={['mk-voice-message-bubble', className].filter(Boolean).join(' ')} />;
}
