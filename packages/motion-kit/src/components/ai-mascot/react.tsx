'use client';

import { useRef, type CSSProperties, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect } from '../../react/use-recipe';
import { createAiMascot, type AiMascotInstance, type AiMascotOptions, type AiMascotState } from './engine';

export interface AiMascotProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>, AiMascotOptions {
  instanceRef?: MutableRefObject<AiMascotInstance | null>;
}

/**
 * <AiMascot state={busy ? 'thinking' : 'idle'} size={48} interactive onPoke={wave} />
 * Every prop changes the running mascot in place. For a live level, use
 * instanceRef.current.setLevel(n) from your audio loop instead of a prop.
 */
export function AiMascot({ state = 'idle', level, size, character, palette, colors, wobble, glow, speed, interactive, follow, blink, labels, onPoke, onStateChange, instanceRef, className, style, ...props }: AiMascotProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<AiMascotInstance | null>(null);
  const handlers = useRef({ onPoke, onStateChange });
  handlers.current = { onPoke, onStateChange };

  useIsomorphicLayoutEffect(() => {
    const created = createAiMascot(ref.current, {
      state,
      level,
      size,
      character,
      palette,
      colors,
      wobble,
      glow,
      speed,
      interactive,
      follow,
      blink,
      labels,
      onPoke: () => handlers.current.onPoke?.(),
      onStateChange: (next: AiMascotState, previous: AiMascotState) => handlers.current.onStateChange?.(next, previous),
    });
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
  const custom = colors ? JSON.stringify(colors) : '';
  const names = labels ? JSON.stringify(labels) : '';
  useIsomorphicLayoutEffect(() => {
    instance.current?.set({
      size,
      character,
      palette: palette ?? null,
      colors: custom ? (JSON.parse(custom) as string[]) : null,
      wobble,
      glow,
      speed,
      interactive,
      follow,
      blink,
      labels: names ? (JSON.parse(names) as AiMascotOptions['labels']) : {},
    });
  }, [size, character, palette, custom, wobble, glow, speed, interactive, follow, blink, names]);

  // The size is on the server's markup too, so the box does not change when the engine starts.
  const sized = size ? ({ '--mk-ai-mascot-size': `${size}px`, ...style } as CSSProperties) : style;
  return <div {...props} ref={ref} className={['mk-ai-mascot', className].filter(Boolean).join(' ')} style={sized} />;
}
