'use client';
import { useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createNotificationStack, type NotificationStackOptions, type NotificationStackInstance } from './engine';

export interface NotificationStackProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children' | 'dangerouslySetInnerHTML'>, NotificationStackOptions {
  instanceRef?: MutableRefObject<NotificationStackInstance | null>;
  children?: never;
  dangerouslySetInnerHTML?: never;
}
export function NotificationStack({ items, expanded, direction, duration, disabled, label, labels, onDismiss, onAction, onExpandedChange, instanceRef, className, children, dangerouslySetInnerHTML: _html, ...props }: NotificationStackProps) {
  const root = useRef<HTMLDivElement>(null);
  const instance = useRef<NotificationStackInstance | null>(null);
  const onDismissRef = useLatest(onDismiss);
  const onActionRef = useLatest(onAction);
  const onExpandedChangeRef = useLatest(onExpandedChange);
  useIsomorphicLayoutEffect(() => {
    const created = createNotificationStack(root.current, { items, expanded, direction, duration, disabled, label, labels, onDismiss: (...args) => onDismissRef.current?.(...args), onAction: (...args) => onActionRef.current?.(...args), onExpandedChange: (...args) => onExpandedChangeRef.current?.(...args) });
    instance.current = created;
    return () => { created.destroy(); instance.current = null; };
    // Options update the existing engine so timers, selection and scroll state survive.
  }, []);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setOptions({ items, expanded, direction, duration, disabled, label, labels });
  }, [items, expanded, direction, duration, disabled, label, labels]);
  useIsomorphicLayoutEffect(() => { if (instanceRef) instanceRef.current = instance.current; return () => { if (instanceRef) instanceRef.current = null; }; }, [instanceRef]);
  return <div {...props} ref={root} className={['mk-notification-stack', className].filter(Boolean).join(' ')}></div>;
}
