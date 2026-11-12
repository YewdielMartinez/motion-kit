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

/** A user / profile item at the end of the actions: avatar (image or initials), name and an optional second line. */
export interface NavUser {
  name: string;
  /** Second line under the name (role, e-mail, plan…). */
  sublabel?: string;
  /** Image URL for the avatar; without it the initials show. */
  avatar?: string;
  /** Initials shown without an image (default: the first letters of the first two words of the name). */
  initials?: string;
  /** Render a link instead of a button. */
  href?: string;
  /** Accessible name (default: name and sublabel). Also the tooltip when the nav collapses to the avatar. */
  label?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}

/** Initials from a name: "Ana Ruiz Pérez" → "AR". */
export const navInitials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => [...word][0] ?? '')
    .join('')
    .toUpperCase();

/** The user chip: <NavUserChip name="Ana Ruiz" sublabel="Admin" /> inside `actions`, or pass `user` to <Nav>. */
export function NavUserChip({ name, sublabel, avatar, initials, href, label, onClick }: NavUser) {
  const content = (
    <>
      <span className="mk-nav__avatar" aria-hidden="true">
        {avatar ? <img src={avatar} alt="" draggable={false} /> : (initials ?? navInitials(name))}
      </span>
      <span className="mk-nav__name">
        <span className="mk-nav__user-name">{name}</span>
        {sublabel ? <span className="mk-nav__sublabel">{sublabel}</span> : null}
      </span>
    </>
  );
  const shared = {
    className: 'mk-nav__button mk-nav__button--action mk-nav__user',
    title: label ?? name,
    'aria-label': label ?? (sublabel ? `${name}, ${sublabel}` : undefined),
    onClick,
  };
  return href ? (
    <a href={href} {...shared}>
      {content}
    </a>
  ) : (
    <button type="button" {...shared}>
      {content}
    </button>
  );
}

export interface NavProps extends Omit<HTMLAttributes<HTMLElement>, 'onSelect'> {
  items: NavItem[];
  /** Value of the current page. */
  active?: string;
  onSelect?: (value: string, event: MouseEvent<HTMLElement>) => void;
  navStyle?: NavStyle | NavStyleAlias;
  accent?: boolean;
  /** Divider lines in sidebar, magnify and wash (default true). Their colour: --mk-nav-divider. */
  dividers?: boolean;
  /** Reveal the surrounding .mk-shell from the first button on mount. */
  reveal?: boolean;
  /** The top button (workspace, account…): give it className "mk-nav__button mk-nav__button--first". */
  first?: ReactNode;
  /** Buttons at the end (className "mk-nav__button mk-nav__button--action"). */
  actions?: ReactNode;
  /** A user / profile chip after the actions (avatar + name + sublabel; only the avatar when the nav collapses). */
  user?: NavUser;
}

/** navigation. Put it inside a <div className="mk-shell"> next to <main className="mk-shell__view">. */
export function Nav({
  items,
  active,
  onSelect,
  navStyle = 'pills',
  accent = false,
  dividers = true,
  reveal = false,
  first,
  actions,
  user,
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
    <nav ref={ref} aria-label="Principal" data-mk-dividers={dividers ? undefined : 'false'} {...props} className={classes}>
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
      {actions || user ? (
        <div className="mk-nav__actions">
          {actions}
          {user ? <NavUserChip {...user} /> : null}
        </div>
      ) : null}
    </nav>
  );
}
