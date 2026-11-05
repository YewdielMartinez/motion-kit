'use client';

import { createContext, createElement, useContext, useRef, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect } from '../../react/use-recipe';
import { createGlowCard, type GlowCardOptions } from './engine';

type Tag = 'div' | 'a' | 'button' | 'article' | 'section' | 'li';

export interface GlowCardProps extends Omit<HTMLAttributes<HTMLElement>, 'children'>, Omit<GlowCardOptions, 'selector'> {
  /** Element to render (default 'div'; 'a' with href, 'button' for actions). */
  as?: Tag;
  /** Container mode: the light lights the borders of every card inside by proximity. */
  group?: boolean;
  /** Cards of a group not rendered with <GlowCard> (default '.mk-glow-card, [data-mk-glow-card]'). */
  selector?: string;
  /** Card surface (--mk-glow-bg) and hairline (--mk-glow-line). */
  background?: string;
  lineColor?: string;
  /** Without the kit card look (only the light): for cards styled by the page. */
  unstyled?: boolean;
  href?: string;
  target?: string;
  rel?: string;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  children?: ReactNode;
}

/** A <GlowCard> inside a <GlowCard group> leaves the light to the group's engine. */
const InGroup = createContext(false);
const px = (value: number | undefined) => (typeof value === 'number' && Number.isFinite(value) ? `${value}px` : undefined);

/**
 * <GlowCard group className="grid">
 *   <GlowCard as="a" href="/plan">…</GlowCard>
 *   <GlowCard>…</GlowCard>
 * </GlowCard>
 * or a single <GlowCard>…</GlowCard>. Colours and sizes are CSS variables (no restart).
 */
export function GlowCard({
  as = 'div',
  group = false,
  selector,
  glowColor,
  size,
  intensity,
  borderWidth,
  radius,
  proximity,
  fill,
  background,
  lineColor,
  unstyled,
  className,
  style,
  children,
  disabled,
  type,
  ...props
}: GlowCardProps) {
  const inGroup = useContext(InGroup);
  const ref = useRef<HTMLElement>(null);
  const engine = !inGroup;
  useIsomorphicLayoutEffect(() => {
    if (!engine) return;
    const instance = createGlowCard(ref.current, { proximity, fill, selector: group ? (selector ?? '.mk-glow-card, [data-mk-glow-card]') : undefined });
    return () => instance.destroy();
  }, [engine, group, proximity, fill, selector]);

  const vars = {
    '--mk-glow-color': glowColor,
    '--mk-glow-size': px(size),
    '--mk-glow-intensity': typeof intensity === 'number' ? String(intensity) : undefined,
    '--mk-glow-border-width': px(borderWidth),
    '--mk-glow-radius': px(radius),
    '--mk-glow-bg': background,
    '--mk-glow-line': lineColor,
  } as CSSProperties;
  const card = !group && !unstyled;
  const classes = [group ? 'mk-glow-group' : card ? 'mk-glow-card' : null, className].filter(Boolean).join(' ');
  const extra = as === 'button' ? { type: type ?? 'button', disabled } : as === 'a' && disabled ? { 'aria-disabled': true } : {};
  // A plain card inside a group still needs to be found by the group's engine.
  const marker = inGroup && unstyled ? { 'data-mk-glow-card': '' } : {};
  const element = createElement(as, { ...props, ...extra, ...marker, ref, className: classes || undefined, style: { ...vars, ...style } }, children);
  return group ? <InGroup.Provider value>{element}</InGroup.Provider> : element;
}
