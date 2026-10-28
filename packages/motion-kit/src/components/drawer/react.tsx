'use client';
import { createContext, useContext, useMemo, type ButtonHTMLAttributes, type DialogHTMLAttributes, type ReactNode } from 'react';
import { Dialog, useSurfaceEngine, useSurfaceRoot, type SurfaceContextValue, type SurfaceRootProps } from '../dialog/react';
import { createDrawer, type DrawerInstance, type DrawerOptions, type DrawerSide } from './engine';

interface DrawerContextValue extends SurfaceContextValue<DrawerInstance> {
  side: DrawerSide;
}

const DrawerContext = createContext<DrawerContextValue | null>(null);

function useDrawerContext(part: string) {
  const value = useContext(DrawerContext);
  if (!value) throw new Error(`<Drawer.${part}> must be inside <Drawer.Root>`);
  return value;
}

export interface DrawerRootProps extends Omit<SurfaceRootProps, 'variant' | 'placement' | 'float' | 'anchor' | 'animateContent'> {
  side?: DrawerSide;
  children?: ReactNode;
}

function Root({ side = 'right', children, ...props }: DrawerRootProps) {
  const surface = useSurfaceRoot<DrawerInstance>(props);
  return <DrawerContext.Provider value={{ ...surface, side }}>{children}</DrawerContext.Provider>;
}

/** A button that opens the drawer; focus returns to it on close. */
function Trigger({ onClick, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const context = useDrawerContext('Trigger');
  return (
    <button
      type="button"
      aria-haspopup="dialog"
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

function Content({ className, children, ...props }: Omit<DialogHTMLAttributes<HTMLDialogElement>, 'open'>) {
  const context = useDrawerContext('Content');
  // The side is part of the engine's options: changing it rebuilds the drawer.
  const options = useMemo(() => ({ ...context.options, side: context.side }) as typeof context.options, [context.options, context.side]);
  const ref = useSurfaceEngine({ ...context, options }, (dialog, engineOptions) => createDrawer(dialog, engineOptions as DrawerOptions));
  return (
    <dialog ref={ref} className={['mk-dialog mk-drawer', className].filter(Boolean).join(' ')} {...props}>
      {children}
    </dialog>
  );
}

/**
 * drawer for React (the Dialog parts inside):
 * <Drawer.Root side="left"><Drawer.Trigger>Filtros</Drawer.Trigger><Drawer.Content>
 *   <Drawer.Header><Drawer.Title>…</Drawer.Title><Drawer.Close /></Drawer.Header>
 *   <Drawer.Body>…</Drawer.Body><Drawer.Footer>…</Drawer.Footer>
 * </Drawer.Content></Drawer.Root>
 */
export const Drawer = {
  Root,
  Trigger,
  Content,
  Header: Dialog.Header,
  Title: Dialog.Title,
  Description: Dialog.Description,
  Actions: Dialog.Actions,
  Body: Dialog.Body,
  Footer: Dialog.Footer,
  Close: Dialog.Close,
};

/** Open state of the surrounding <Drawer.Root>. */
export function useDrawer() {
  const context = useDrawerContext('useDrawer');
  return { open: context.open, setOpen: context.setOpen, side: context.side, instance: context.instance };
}
