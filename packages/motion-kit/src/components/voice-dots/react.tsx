'use client';
import { useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect } from '../../react/use-recipe';
import { createVoiceDots, type VoiceDotsInstance, type VoiceDotsOptions } from './engine';

export interface VoiceDotsProps extends HTMLAttributes<HTMLDivElement>, VoiceDotsOptions {
  /** A microphone stream or a playing <audio>/<video> to follow. */
  source?: MediaStream | HTMLMediaElement | null;
  /** The voice's level, 0…1 (one or one per dot), when the app measures it. */
  level?: number | number[];
  instanceRef?: MutableRefObject<VoiceDotsInstance | null>;
}

/** <VoiceDots state={listening ? 'listening' : 'idle'} source={micStream} /> */
export function VoiceDots({ state = 'idle', count, colorful, size, labels, source, level, instanceRef, className, ...props }: VoiceDotsProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<VoiceDotsInstance | null>(null);
  useIsomorphicLayoutEffect(() => {
    const created = createVoiceDots(ref.current, { state, count, colorful, size, labels });
    instance.current = created;
    if (instanceRef) instanceRef.current = created;
    return () => {
      created.destroy();
      instance.current = null;
      if (instanceRef) instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, colorful, size]);
  useIsomorphicLayoutEffect(() => {
    if (instance.current && instance.current.state !== state) instance.current.setState(state);
  }, [state]);
  useIsomorphicLayoutEffect(() => {
    const dots = instance.current;
    if (!dots || !source) return;
    let stop: (() => void) | null = null;
    let gone = false;
    void dots.listen(source).then((done) => {
      if (gone) done();
      else stop = done;
    }).catch((error: unknown) => {
      if (!gone) ref.current?.dispatchEvent(new CustomEvent('mk:error', { bubbles: true, detail: { error } }));
    });
    return () => {
      gone = true;
      stop?.();
    };
  }, [source, count, colorful, size]);
  useIsomorphicLayoutEffect(() => {
    if (level !== undefined) instance.current?.setLevel(level);
  }, [level]);
  return <div {...props} ref={ref} className={['mk-voice-dots', className].filter(Boolean).join(' ')} />;
}
