'use client';

import { createContext, useContext, useRef, type ButtonHTMLAttributes, type DialogHTMLAttributes, type MutableRefObject, type ReactNode } from 'react';
import { useLatest } from '../../react/use-recipe';
import { useSurfaceEngine, useSurfaceRoot, type SurfaceContextValue, type SurfaceRootProps } from '../dialog/react';
import type { AnchorPlacement } from '../../motion/anchor';
import { createMenu, type MenuDensity, type MenuInstance } from './engine';

interface MenuContextValue extends SurfaceContextValue<MenuInstance> {
  ticket: boolean;
  onSelect: MutableRefObject<((value: string, item: HTMLElement) => void) | undefined>;
  closeOnSelect: boolean;
}

const MenuContext = createContext<MenuContextValue | null>(null);

function useMenuContext(part: string) {
  const value = useContext(MenuContext);
  if (!value) throw new Error(`<Menu.${part}> must be inside <Menu.Root>`);
  return value;
}

export interface MenuRootProps extends Omit<SurfaceRootProps, 'placement' | 'backdrop' | 'drag' | 'autoResize'> {
  ticket?: boolean;
  /** Preferred side and alignment next to the trigger (default 'bottom-start'); flips and shifts to stay visible. */
  placement?: AnchorPlacement;
  onSelect?: (value: string, item: HTMLElement) => void;
  closeOnSelect?: boolean;
  children?: ReactNode;
}

function Root({ onSelect, closeOnSelect = true, ticket = false, placement, children, ...props }: MenuRootProps) {
  const surface = useSurfaceRoot<MenuInstance>(placement ? { ...props, anchorPlacement: placement } : props);
  const select = useLatest(onSelect);
  return <MenuContext.Provider value={{ ...surface, onSelect: select, closeOnSelect, ticket }}>{children}</MenuContext.Provider>;
}

function Trigger({ onClick, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const context = useMenuContext('Trigger');
  return (
    <button
      type="button"
      aria-haspopup="menu"
      aria-expanded={context.open}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        context.origin.current = event.currentTarget;
        context.setOpen(!context.open);
      }}
    >
      {children}
    </button>
  );
}

export interface MenuContentProps extends Omit<DialogHTMLAttributes<HTMLDialogElement>, 'open'> {
  /** 'compact' makes the options 36 px tall instead of 48 (changes in place). */
  density?: MenuDensity;
}

function Content({ density, className, children, ...props }: MenuContentProps) {
  const context = useMenuContext('Content');
  const closeOnSelect = useRef(context.closeOnSelect);
  closeOnSelect.current = context.closeOnSelect;
  // The surface's own `placement` is always 'anchor' for a menu; its side comes as `anchorPlacement`.
  const ref = useSurfaceEngine(context, (dialog, { placement: _surface, ...options }) =>
    createMenu(dialog, { ...options, ticket: context.ticket, closeOnSelect: closeOnSelect.current, onSelect: (value, item) => context.onSelect.current?.(value, item) }),
  );
  return (
    <dialog ref={ref} data-mk-density={density === 'compact' ? 'compact' : undefined} className={['mk-dialog mk-menu', className].filter(Boolean).join(' ')} {...props}>
      {children}
    </dialog>
  );
}

function Item({ value, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { value?: string }) {
  return (
    <button type="button" data-mk-item="" data-mk-value={value} {...props}>
      {children}
    </button>
  );
}

function Separator() {
  return <hr data-mk-separator="" />;
}

/** options menu: <Menu.Root onSelect><Menu.Trigger/><Menu.Content><Menu.Item value/>…</Menu.Content></Menu.Root>. */
export const Menu = { Root, Trigger, Content, Item, Separator };
