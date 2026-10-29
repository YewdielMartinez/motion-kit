'use client';
import { useRef, type HTMLAttributes, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createSwipeActions } from './engine';

export interface SwipeAction {
  id: string;
  label: string;
  /** Glyph or icon inside the round button. */
  icon?: ReactNode;
  tone?: 'neutral' | 'danger' | 'accent';
  /** The row folds away after it runs (the app then removes it). */
  remove?: boolean;
  /** Run by a long swipe on its side. */
  primary?: boolean;
}

export interface SwipeRowProps extends Omit<HTMLAttributes<HTMLLIElement>, 'children'> {
  left?: SwipeAction[];
  right?: SwipeAction[];
  children?: ReactNode;
}

function Actions({ side, actions }: { side: 'left' | 'right'; actions: SwipeAction[] }) {
  return (
    <div data-mk-swipe-actions={side}>
      {actions.map((action) => (
        <button
          key={action.id}
          type="button"
          data-mk-swipe-action={action.id}
          data-mk-tone={action.tone}
          data-mk-swipe-remove={action.remove ? '' : undefined}
          data-mk-swipe-primary={action.primary ? '' : undefined}
          aria-label={action.label}
        >
          {action.icon ?? action.label}
        </button>
      ))}
    </div>
  );
}

/** One row: its face (children) and the actions behind each side. */
function Row({ left, right, children, ...props }: SwipeRowProps) {
  return (
    <li {...props} data-mk-swipe-row="">
      {left?.length ? <Actions side="left" actions={left} /> : null}
      <div data-mk-swipe-content="">{children}</div>
      {right?.length ? <Actions side="right" actions={right} /> : null}
    </li>
  );
}

export interface SwipeActionsProps extends Omit<HTMLAttributes<HTMLUListElement>, 'onChange'> {
  fullSwipe?: number;
  /** An action ran (a removing one after its row folded away): update your data here. */
  onAction?: (action: string, row: HTMLElement) => void;
  children?: ReactNode;
}

function Root({ fullSwipe, onAction, className, children, ...props }: SwipeActionsProps) {
  const ref = useRef<HTMLUListElement>(null);
  const action = useLatest(onAction);
  useIsomorphicLayoutEffect(() => {
    const instance = createSwipeActions(ref.current, { fullSwipe, onAction: (id, row) => action.current?.(id, row) });
    return () => instance.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fullSwipe]);
  return (
    <ul {...props} ref={ref} className={['mk-swipe-actions', className].filter(Boolean).join(' ')}>
      {children}
    </ul>
  );
}

/**
 * <SwipeActions onAction={(id, row) => …}><SwipeActions.Row key={mail.id} data-id={mail.id} right={[{ id: 'delete', label: 'Eliminar', remove: true, tone: 'danger' }]}>…</SwipeActions.Row></SwipeActions>
 */
export const SwipeActions = Object.assign(Root, { Row });
