'use client';

import { useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect } from '../../react/use-recipe';
import { createVoiceAura, type VoiceAuraInstance, type VoiceAuraOptions } from './engine';

export interface VoiceAuraProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>, VoiceAuraOptions {
  /** A microphone stream or a playing <audio>/<video> to follow (its tracks stay yours). */
  source?: MediaStream | HTMLMediaElement | null;
  instanceRef?: MutableRefObject<VoiceAuraInstance | null>;
}

/**
 * <div style={{ position: 'relative' }}>…<VoiceAura state={speaking ? 'speaking' : 'idle'} level={level} /></div>
 * Every prop changes the running aura in place.
 */
export function VoiceAura({
  state = 'idle',
  level,
  speed,
  expressiveness,
  intensity,
  height,
  colors,
  visible = true,
  source,
  instanceRef,
  className,
  ...props
}: VoiceAuraProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<VoiceAuraInstance | null>(null);
  useIsomorphicLayoutEffect(() => {
    const created = createVoiceAura(ref.current, { state, level, speed, expressiveness, intensity, height, colors, visible });
    instance.current = created;
    if (instanceRef) instanceRef.current = created;
    return () => {
      created.destroy();
      instance.current = null;
      if (instanceRef) instanceRef.current = null;
    };
    // Created once; the effects below carry every change into it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setState(state);
  }, [state]);
  useIsomorphicLayoutEffect(() => {
    if (level !== undefined) instance.current?.setLevel(level);
  }, [level]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.set({ speed, expressiveness, intensity });
  }, [speed, expressiveness, intensity]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.set({ height: height ?? null });
  }, [height]);
  const palette = colors ? JSON.stringify(colors) : '';
  useIsomorphicLayoutEffect(() => {
    instance.current?.set({ colors: palette ? (JSON.parse(palette) as VoiceAuraOptions['colors']) : null });
  }, [palette]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.set({ visible });
  }, [visible]);
  useIsomorphicLayoutEffect(() => {
    const aura = instance.current;
    if (!aura || !source) return;
    const follow = source instanceof HTMLMediaElement ? aura.connectElement(source) : aura.connect(source);
    void follow.catch((error: unknown) => ref.current?.dispatchEvent(new CustomEvent('mk:error', { bubbles: true, detail: { error } })));
    return () => aura.disconnect();
  }, [source]);
  return <div {...props} ref={ref} className={['mk-voice-aura', className].filter(Boolean).join(' ')} />;
}
