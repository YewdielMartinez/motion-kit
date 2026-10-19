'use client';

import { useRef, useState } from 'react';
import { useIsomorphicLayoutEffect } from './use-recipe';
import { createSlotText, type SlotTextInstance, type SlotTextOptions } from '../recipes/slot-text/create-slot-text';

export interface SlotTextProps extends Omit<SlotTextOptions, 'text' | 'accessibleCopy'> {
  text: string;
  className?: string;
}

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * Text whose letters roll when it changes (Stepbro's SlotText). The server
 * renders the text itself; React never reconciles the letters (they belong to
 * the recipe), and screen readers read the plain copy.
 */
export function SlotText({ text, className, direction, duration, stagger, exitOffset, colorFade, maxTilt }: SlotTextProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const instance = useRef<SlotTextInstance | null>(null);
  const [initial] = useState(text);
  // A stable object: React 19 re-applies innerHTML when this prop changes identity.
  const [html] = useState(() => ({ __html: escapeHtml(text) }));
  useIsomorphicLayoutEffect(() => {
    const created = createSlotText(ref.current, { direction, duration, stagger, exitOffset, colorFade, maxTilt, text: initial, accessibleCopy: false });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // The recipe is created once; the text is pushed below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useIsomorphicLayoutEffect(() => {
    instance.current?.set(text);
  }, [text]);
  return (
    <span className={className}>
      <span className="mk-sr-only">{text}</span>
      <span ref={ref} aria-hidden="true" dangerouslySetInnerHTML={html} />
    </span>
  );
}
