'use client';

import { useRef, type CSSProperties } from 'react';
import { useIsomorphicLayoutEffect } from '../../react/use-recipe';
import { createChatBackground, type ChatBackgroundInstance } from './engine';

export interface ChatBackgroundProps {
  /** 0…1 (the microphone's, see audioEnergy); onboarding's busy state goes to 1.6. */
  energy?: number;
  scale?: number;
  className?: string;
  style?: CSSProperties;
}

/** Stepbro's chat background. Put it first inside a positioned container. */
export function ChatBackground({ energy = 0, scale = 1, className, style }: ChatBackgroundProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<ChatBackgroundInstance | null>(null);
  useIsomorphicLayoutEffect(() => {
    const created = createChatBackground(ref.current, { energy, scale });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // Created once; energy and scale are pushed below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setEnergy(energy);
  }, [energy]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setScale(scale);
  }, [scale]);
  return <div ref={ref} className={['mk-chat-background', className].filter(Boolean).join(' ')} style={style} />;
}
