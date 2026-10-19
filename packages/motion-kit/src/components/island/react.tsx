'use client';

import { useRef, type HTMLAttributes, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createIsland, type IslandInstance, type IslandOptions } from './engine';

export interface IslandPanel {
  name: string;
  /** Accessible name of its button. */
  label: string;
  /** Button content; the menu's nine dots by default. */
  icon?: ReactNode;
  /** Light button (iyo's cart). */
  light?: boolean;
  content: ReactNode;
}

export interface IslandProps extends Omit<HTMLAttributes<HTMLElement>, 'onChange'>, Omit<IslandOptions, 'onChange'> {
  brand?: ReactNode;
  /** The call to action that fades out while a panel is open. */
  cta?: { href: string; label: ReactNode };
  panels: IslandPanel[];
  /** Keep it (and its backdrop) inside a positioned parent instead of fixed over the page. */
  contained?: boolean;
  onChange?: (active: string | null) => void;
  /** Receives the live instance (open, close, toggle, ready). */
  instanceRef?: { current: IslandInstance | null };
}

/** The nine static dots of iyo's menu button. */
export function IslandDots() {
  return (
    <span className="mk-island__dots" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => (
        <i key={i} />
      ))}
    </span>
  );
}

/** iyo.ai's floating navbar. */
export function Island({
  brand,
  cta,
  panels,
  contained = false,
  entrance,
  closeOnScroll,
  closeOnNavigate,
  focusOnOpen,
  onChange,
  instanceRef,
  className,
  ...props
}: IslandProps) {
  const ref = useRef<HTMLElement>(null);
  const change = useLatest(onChange);
  useIsomorphicLayoutEffect(() => {
    const instance = createIsland(ref.current, {
      entrance,
      closeOnScroll,
      closeOnNavigate,
      focusOnOpen,
      onChange: (active) => change.current?.(active),
    });
    if (instanceRef) instanceRef.current = instance;
    return () => {
      instance.destroy();
      if (instanceRef) instanceRef.current = null;
    };
    // The panels' names define the markup the engine reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panels.map((panel) => panel.name).join(), entrance, closeOnScroll, closeOnNavigate, focusOnOpen]);
  const classes = ['mk-island', contained && 'mk-island--contained', className].filter(Boolean).join(' ');
  return (
    <nav ref={ref} aria-label="Principal" {...props} className={classes}>
      <button type="button" className="mk-island__backdrop" data-mk-island-close tabIndex={-1} aria-label="Cerrar" />
      <div className="mk-island__shell">
        <div className="mk-island__glass" aria-hidden="true" />
        <div className="mk-island__header">
          {brand ? <span className="mk-island__brand">{brand}</span> : <span />}
          <div className="mk-island__actions">
            {cta ? (
              <a className="mk-island__cta" href={cta.href}>
                {cta.label}
              </a>
            ) : null}
            {panels.map((panel, i) => (
              <span key={panel.name} style={{ display: 'contents' }}>
                {i > 0 ? <span className="mk-island__separator" aria-hidden="true" /> : null}
                <button
                  type="button"
                  className={panel.light ? 'mk-island__button mk-island__button--light' : 'mk-island__button'}
                  data-mk-island-toggle={panel.name}
                  aria-label={panel.label}
                >
                  {panel.icon ?? <IslandDots />}
                </button>
              </span>
            ))}
          </div>
        </div>
        <div className="mk-island__content">
          <div>
            {panels.map((panel) => (
              <section key={panel.name} className="mk-island__panel" data-mk-island-panel={panel.name} aria-label={panel.label}>
                {panel.content}
              </section>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
}
