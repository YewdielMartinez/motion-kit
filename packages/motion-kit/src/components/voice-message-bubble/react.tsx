'use client';
import { useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect } from '../../react/use-recipe';
import { createVoiceMessageBubble, type VoiceMessageBubbleInstance, type VoiceMessageBubbleOptions } from './engine';

export interface VoiceMessageBubbleProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onPlay' | 'onPause' | 'onEnded' | 'onError' | 'onTimeUpdate'>, VoiceMessageBubbleOptions {
  instanceRef?: MutableRefObject<VoiceMessageBubbleInstance | null>;
}
export function VoiceMessageBubble({ src, peaks, label, disabled, playbackRates, onStateChange, onTimeUpdate, onPlay, onPause, onEnded, onError, direction, author, timestamp, dateTime, status, instanceRef, className, ...props }: VoiceMessageBubbleProps) {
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
  return <div {...props} ref={root} className={['mk-voice-message-bubble', className].filter(Boolean).join(' ')} />;
}
