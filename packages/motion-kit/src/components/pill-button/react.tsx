'use client';
import { useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect } from '../../react/use-recipe';
import { createPillButton, PILL_ARROW } from './engine';

export interface PillButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Start as the circle and spread into the pill on hover. */
  expand?: boolean;
  /** The icon (default: an arrow). */
  icon?: ReactNode;
}

/** <PillButton onClick={ask}>Haz una pregunta</PillButton> */
export function PillButton({ expand, icon, className, children, type = 'button', ...props }: PillButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  useIsomorphicLayoutEffect(() => {
    const instance = createPillButton(ref.current, { expand });
    return () => instance.destroy();
  }, [expand]);
  return (
    <button {...props} type={type} ref={ref} className={['mk-pill-button', className].filter(Boolean).join(' ')}>
      <span data-mk-pill-label="">{children}</span>
      {icon ? (
        <span data-mk-pill-icon="" aria-hidden="true">
          {icon}
        </span>
      ) : (
        <span data-mk-pill-icon="" aria-hidden="true" dangerouslySetInnerHTML={{ __html: PILL_ARROW }} />
      )}
    </button>
  );
}
