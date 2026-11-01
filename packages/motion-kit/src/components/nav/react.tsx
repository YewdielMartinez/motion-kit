'use client';

import { useRef, type HTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect } from '../../react/use-recipe';
import { revealShell, toNavStyle, type NavStyle, type NavStyleAlias } from './engine';

export interface NavItem {
  value: string;
  label: ReactNode;
  icon?: ReactNode;
  /** Render a link instead of a button. */
  href?: string;
  /** Hidden in the phone bar. */
  hideOnMobile?: boolean;
}

export interface NavProps extends Omit<HTMLAttributes<HTMLElement>, 'onSelect'> {
  items: NavItem[];
  /** Value of the current page. */
  active?: string;
  onSelect?: (value: string, event: MouseEvent<HTMLElement>) => void;
  navStyle?: NavStyle | NavStyleAlias;
  accent?: boolean;
  /** Reveal the surrounding .mk-shell from the first button on mount. */
  reveal?: boolean;
  /** The top button (workspace, account…): give it className "mk-nav__button mk-nav__button--first". */
  first?: ReactNode;
  /** Buttons at the end (className "mk-nav__button mk-nav__button--action"). */
  actions?: ReactNode;
}

/** navigation. Put it inside a <div className="mk-shell"> next to <main className="mk-shell__view">. */
export function Nav({
  items,
  active,
  onSelect,
  navStyle = 'pills',
  accent = false,
  reveal = false,
  first,
  actions,
  className,
  ...props
}: NavProps) {
  const ref = useRef<HTMLElement>(null);
  useIsomorphicLayoutEffect(() => {
    if (!reveal || !ref.current) return;
    const handle = revealShell(ref.current);
    return () => handle?.cancel();
    // Only on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const classes = ['mk-nav', `mk-nav--${toNavStyle(navStyle) ?? 'pills'}`, accent && 'mk-nav--accent', className].filter(Boolean).join(' ');
  return (
    <nav ref={ref} aria-label="Principal" {...props} className={classes}>
      {first}
      <div className="mk-nav__buttons">
        {items.map((item) => {
          const shared = {
            className: 'mk-nav__button',
            'aria-current': item.value === active ? ('page' as const) : undefined,
            'data-mk-value': item.value,
            'data-mk-hide-mobile': item.hideOnMobile ? '' : undefined,
            onClick: (event: MouseEvent<HTMLElement>) => onSelect?.(item.value, event),
          };
          const content = (
            <>
              {item.icon ? (
                <span className="mk-nav__icon" aria-hidden="true">
                  {item.icon}
                </span>
              ) : null}
              <span className="mk-nav__name">{item.label}</span>
            </>
          );
          return item.href ? (
            <a key={item.value} href={item.href} {...shared}>
              {content}
            </a>
          ) : (
            <button key={item.value} type="button" {...shared}>
              {content}
            </button>
          );
        })}
      </div>
      {actions ? <div className="mk-nav__actions">{actions}</div> : null}
    </nav>
  );
}
