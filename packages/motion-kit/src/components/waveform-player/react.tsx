'use client';
import { useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect } from '../../react/use-recipe';
import { createWaveformPlayer, type WaveformPlayerInstance, type WaveformPlayerOptions } from './engine';

export interface WaveformPlayerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onPlay' | 'onPause' | 'onEnded' | 'onError' | 'onTimeUpdate'>, WaveformPlayerOptions {
  instanceRef?: MutableRefObject<WaveformPlayerInstance | null>;
}
export function WaveformPlayer({ src, peaks, label, disabled, playbackRates, onStateChange, onTimeUpdate, onPlay, onPause, onEnded, onError, instanceRef, className, ...props }: WaveformPlayerProps) {
  const root = useRef<HTMLDivElement>(null);
  const instance = useRef<WaveformPlayerInstance | null>(null);
  useIsomorphicLayoutEffect(() => {
    const created = createWaveformPlayer(root.current);
    instance.current = created;
    return () => { created.destroy(); instance.current = null; };
  }, []);
  useIsomorphicLayoutEffect(() => {
    instance.current?.update({ src, peaks, label, disabled, playbackRates, onStateChange, onTimeUpdate, onPlay, onPause, onEnded, onError });
  });
  useIsomorphicLayoutEffect(() => {
    if (instanceRef) instanceRef.current = instance.current;
    return () => { if (instanceRef) instanceRef.current = null; };
  }, [instanceRef]);
  return <div {...props} ref={root} className={['mk-waveform-player', className].filter(Boolean).join(' ')} />;
}
