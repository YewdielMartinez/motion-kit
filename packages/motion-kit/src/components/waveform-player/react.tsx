'use client';
import { useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect } from '../../react/use-recipe';
import { createWaveformPlayer, type WaveformPlayerInstance, type WaveformPlayerOptions } from './engine';

export interface WaveformPlayerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onPlay' | 'onPause' | 'onEnded' | 'onError' | 'onTimeUpdate' | 'children' | 'dangerouslySetInnerHTML'>, WaveformPlayerOptions {
  instanceRef?: MutableRefObject<WaveformPlayerInstance | null>;
}
export function WaveformPlayer({ src, peaks, label, disabled, playbackRates, onStateChange, onTimeUpdate, onPlay, onPause, onEnded, onError, instanceRef, className, ...props }: WaveformPlayerProps) {
  // The engine owns descendants. Also filter runtime JS props that bypass the public type.
  const { children: _children, dangerouslySetInnerHTML: _html, ...rootProps } = props as HTMLAttributes<HTMLDivElement>;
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
  return <div {...rootProps} ref={root} className={['mk-waveform-player', className].filter(Boolean).join(' ')} />;
}
