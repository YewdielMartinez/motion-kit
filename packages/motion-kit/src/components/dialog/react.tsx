'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type DialogHTMLAttributes,
  type HTMLAttributes,
  type MutableRefObject,
  type ReactNode,
} from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { MkIcon } from '../icon';
import { createDialog, type DialogInstance, type DialogOptions } from './engine';

export { MkIcon };

export type SurfaceOptions = Omit<DialogOptions, 'onOpen' | 'onClose' | 'triggers'>;

export interface SurfaceContextValue<I> {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** The control the next open grows from (set by the Trigger). */
  origin: MutableRefObject<HTMLElement | null>;
  instance: MutableRefObject<I | null>;
  options: SurfaceOptions;
}

export interface SurfaceRootProps extends SurfaceOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: ReactNode;
}

/** Open state (controlled or not) shared by a surface's parts. Used by Dialog and Menu. */
export function useSurfaceRoot<I>({ open: controlled, defaultOpen = false, onOpenChange, children: _children, ...options }: SurfaceRootProps): SurfaceContextValue<I> {
  const [uncontrolled, setUncontrolled] = useState(defaultOpen);
  const open = controlled ?? uncontrolled;
  const current = useLatest(open);
  const change = useLatest(onOpenChange);
  const isControlled = controlled !== undefined;
  const setOpen = useCallback(
    (next: boolean) => {
      if (next === current.current) return;
      current.current = next;
      if (!isControlled) setUncontrolled(next);
      change.current?.(next);
    },
    [isControlled, current, change],
  );
  const origin = useRef<HTMLElement | null>(null);
  const instance = useRef<I | null>(null);
  const optionKey = JSON.stringify(options);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const stable = useMemo(() => options, [optionKey]);
  return useMemo(() => ({ open, setOpen, origin, instance, options: stable }), [open, setOpen, stable]);
}

const DialogContext = createContext<SurfaceContextValue<DialogInstance> | null>(null);

function useDialogContext(part: string) {
  const value = useContext(DialogContext);
  if (!value) throw new Error(`<Dialog.${part}> must be inside <Dialog.Root>`);
  return value;
}

function Root(props: SurfaceRootProps) {
  const value = useSurfaceRoot<DialogInstance>(props);
  return <DialogContext.Provider value={value}>{props.children}</DialogContext.Provider>;
}

/** A button that opens the dialog and is the shape it grows from. */
function Trigger({ onClick, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const context = useDialogContext('Trigger');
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

export interface DialogContentProps extends Omit<DialogHTMLAttributes<HTMLDialogElement>, 'open'> {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Skip the base class (style it yourself). */
  unstyled?: boolean;
}

/**
 * Runs a surface engine on a <dialog> and follows the root's open state.
 * Shared with Menu (which passes its own engine).
 */
export function useSurfaceEngine<I extends DialogInstance>(
  context: SurfaceContextValue<I>,
  create: (dialog: HTMLDialogElement, options: DialogOptions) => I,
) {
  const ref = useRef<HTMLDialogElement>(null);
  const setOpen = useLatest(context.setOpen);
  useIsomorphicLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const created = create(dialog, { ...context.options, triggers: false, onClose: () => setOpen.current(false) });
    context.instance.current = created;
    if (context.open) created.open(context.origin.current ?? undefined);
    return () => {
      created.destroy();
      context.instance.current = null;
    };
    // The engine is rebuilt only when its options change; open state is followed below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context.options]);
  useIsomorphicLayoutEffect(() => {
    const instance = context.instance.current;
    if (!instance) return;
    if (context.open && !instance.isOpen) {
      instance.open(context.origin.current ?? undefined);
      context.origin.current = null;
    } else if (!context.open && instance.isOpen) instance.close();
  }, [context.open]);
  return ref;
}

function Content({ size = 'md', unstyled, className, children, ...props }: DialogContentProps) {
  const context = useDialogContext('Content');
  const ref = useSurfaceEngine(context, createDialog);
  const classes = [unstyled ? null : 'mk-dialog', !unstyled && size !== 'md' ? `mk-dialog--${size}` : null, className].filter(Boolean).join(' ');
  return (
    <dialog ref={ref} className={classes || undefined} {...props}>
      {children}
    </dialog>
  );
}

const partOf = (name: string) =>
  function Part({ children, ...props }: HTMLAttributes<HTMLElement>) {
    const Tag = (name === 'header' ? 'header' : name === 'footer' ? 'footer' : name === 'title' ? 'h2' : name === 'description' ? 'p' : 'div') as 'div';
    return (
      <Tag data-mk-part={name} {...props}>
        {children}
      </Tag>
    );
  };

function Close({ children, label = 'Cerrar', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label?: string }) {
  return (
    <button type="button" data-mk-part="close" aria-label={children ? undefined : label} {...props}>
      {children ?? <MkIcon name="close" />}
    </button>
  );
}

function Handle({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" data-mk-part="handle" {...props}>
      {children ?? <MkIcon name="expand" size={18} />}
    </button>
  );
}

/**
 * Stepbro's dialog for React:
 * <Dialog.Root><Dialog.Trigger>Crear</Dialog.Trigger><Dialog.Content>
 *   <Dialog.Header><Dialog.Title>…</Dialog.Title><Dialog.Close /></Dialog.Header>
 *   <Dialog.Body>…</Dialog.Body><Dialog.Footer>…</Dialog.Footer>
 * </Dialog.Content></Dialog.Root>
 */
export const Dialog = {
  Root,
  Trigger,
  Content,
  Header: partOf('header'),
  Title: partOf('title'),
  Description: partOf('description'),
  Actions: partOf('actions'),
  Body: partOf('body'),
  Footer: partOf('footer'),
  Close,
  Handle,
};

/** The dialog instance of the surrounding <Dialog.Root> (open, close, float…). */
export function useDialog() {
  const context = useDialogContext('useDialog');
  return { open: context.open, setOpen: context.setOpen, instance: context.instance };
}
