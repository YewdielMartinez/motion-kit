'use client';

import { useRef, type CSSProperties } from 'react';
import { useIsomorphicLayoutEffect } from '../../react/use-recipe';
import { createChatBackground, type ChatBackgroundInstance, type ChatBackgroundOptions } from './engine';

export interface ChatBackgroundProps extends Omit<ChatBackgroundOptions, 'energy' | 'scale'> {
  /** 0…1 (the microphone's, see audioEnergy); onboarding's busy state goes to 1.6. */
  energy?: number;
  scale?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * chat background. Put it first inside a positioned container. Every option updates the running
 * background in place; a new `colors` array with the same colours does nothing.
 */
export function ChatBackground({
  energy = 0,
  scale = 1,
  variant,
  preset,
  colors,
  blobs,
  size,
  blur,
  intensity,
  speed,
  grain,
  grainStrength,
  background,
  interactive,
  paused,
  className,
  style,
}: ChatBackgroundProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<ChatBackgroundInstance | null>(null);
  // Compare colours by content, so an inline array never recreates anything.
  const colorsKey = colors === undefined ? undefined : JSON.stringify(colors);
  const config = { variant, preset, colors: colorsKey === undefined ? undefined : (JSON.parse(colorsKey) as string[] | string), blobs, size, blur, intensity, speed, grain, grainStrength, background, interactive, paused };
  const configKey = JSON.stringify(config);
  const applied = useRef(configKey);
  const latest = useRef({ energy, scale, config });
  latest.current = { energy, scale, config };
  useIsomorphicLayoutEffect(() => {
    const { energy: e, scale: s, config: c } = latest.current;
    const created = createChatBackground(ref.current, { energy: e, scale: s, ...c });
    instance.current = created;
    applied.current = configKey;
    return () => {
      created.destroy();
      instance.current = null;
    };
  }, []);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setEnergy(energy);
  }, [energy]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setScale(scale);
  }, [scale]);
  // `undefined` gives an option back to its preset or default.
  useIsomorphicLayoutEffect(() => {
    if (applied.current === configKey) return;
    applied.current = configKey;
    instance.current?.set(latest.current.config);
  }, [configKey]);
  return <div ref={ref} className={['mk-chat-background', className].filter(Boolean).join(' ')} style={style} />;
}
