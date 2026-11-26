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
  type RefObject,
} from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { MkIcon } from '../icon';
import { createDialog, type DialogInstance, type DialogLabels, type DialogOptions } from './engine';

export { MkIcon };

export type SurfaceOptions = Omit<DialogOptions, 'onOpen' | 'onClose' | 'triggers'>;

export interface SurfaceContextValue<I> {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** The control the next open grows from (set by the Trigger). */
  origin: MutableRefObject<HTMLElement | null>;
  /** The Root's `anchor`, read when it opens without a Trigger. */
  anchor: MutableRefObject<SurfaceAnchor | undefined>;
  /** The Root's `onAfterClose`, read when the close animation ends (a new function never rebuilds the engine). */
  afterClose: MutableRefObject<(() => void) | undefined>;
  instance: MutableRefObject<I | null>;
  options: SurfaceOptions;
  /** Texts of the close button and the float handle (changed in place, never rebuilds the engine). */
  labels?: DialogLabels;
}

/** The close label of the surrounding Root (Dialog or Drawer), for `<Close>`. */
export const SurfaceLabelsContext = createContext<DialogLabels | undefined>(undefined);

/** A control given by ref or as the element itself. */
export type SurfaceAnchor = RefObject<HTMLElement | null> | HTMLElement | null;

const anchorOf = (anchor: SurfaceAnchor | undefined): HTMLElement | null =>
  !anchor ? null : anchor instanceof HTMLElement ? anchor : anchor.current;

export interface SurfaceRootProps extends Omit<SurfaceOptions, 'anchor'> {
  /**
   * The control it grows from and is placed against when it opens without a Trigger (`open` set by code): a ref or
   * the element. Without it, the control pressed just before (or the focused one) is used.
   */
  anchor?: SurfaceAnchor;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: ReactNode;
}

/** Open state (controlled or not) shared by a surface's parts. Used by Dialog and Menu. */
export function useSurfaceRoot<I>({ open: controlled, defaultOpen = false, onOpenChange, children: _children, labels, anchor: anchorProp, onAfterClose, ...options }: SurfaceRootProps): SurfaceContextValue<I> {
  const anchor = useLatest<SurfaceAnchor | undefined>(anchorProp);
  const afterClose = useLatest(onAfterClose);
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
  // Same texts in a new object are the same labels.
  const labelsKey = JSON.stringify(labels ?? null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const stableLabels = useMemo(() => labels, [labelsKey]);
  return useMemo(() => ({ open, setOpen, origin, anchor, afterClose, instance, options: stable, labels: stableLabels }), [open, setOpen, anchor, afterClose, stable, stableLabels]);
}

const DialogContext = createContext<SurfaceContextValue<DialogInstance> | null>(null);

function useDialogContext(part: string) {
  const value = useContext(DialogContext);
  if (!value) throw new Error(`<Dialog.${part}> must be inside <Dialog.Root>`);
  return value;
}

function Root(props: SurfaceRootProps) {
  const value = useSurfaceRoot<DialogInstance>(props);
  return (
    <DialogContext.Provider value={value}>
      <SurfaceLabelsContext.Provider value={value.labels}>{props.children}</SurfaceLabelsContext.Provider>
    </DialogContext.Provider>
  );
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
  /** A hairline under the header and over the footer (colour: --mk-dialog-divider). */
  dividers?: boolean;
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
    const created = create(dialog, { ...context.options, labels: context.labels, triggers: false, onClose: () => setOpen.current(false), onAfterClose: () => context.afterClose.current?.() });
    context.instance.current = created;
    if (context.open) created.open(context.origin.current ?? anchorOf(context.anchor.current) ?? undefined);
    return () => {
      created.destroy();
      context.instance.current = null;
    };
    // The engine is rebuilt only when its options change; open state is followed below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context.options]);
  // New texts reach the running engine in place.
  useIsomorphicLayoutEffect(() => {
    context.instance.current?.setLabels?.(context.labels ?? {});
  }, [context.labels, context.instance]);
  useIsomorphicLayoutEffect(() => {
    const instance = context.instance.current;
    if (!instance) return;
    if (context.open && !instance.isOpen) {
      instance.open(context.origin.current ?? anchorOf(context.anchor.current) ?? undefined);
      context.origin.current = null;
    } else if (!context.open && instance.isOpen) instance.close();
  }, [context.open]);
  return ref;
}

function Content({ size = 'md', dividers, unstyled, className, children, ...props }: DialogContentProps) {
  const context = useDialogContext('Content');
  const ref = useSurfaceEngine(context, createDialog);
  const classes = [unstyled ? null : 'mk-dialog', !unstyled && size !== 'md' ? `mk-dialog--${size}` : null, className].filter(Boolean).join(' ');
  return (
    <dialog ref={ref} className={classes || undefined} data-mk-dividers={dividers ? '' : undefined} {...props}>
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

function Close({ children, label, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label?: string }) {
  const labels = useContext(SurfaceLabelsContext);
  return (
    <button type="button" data-mk-part="close" aria-label={children ? undefined : (label ?? labels?.close ?? 'Cerrar')} {...props}>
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
 * dialog for React:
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
