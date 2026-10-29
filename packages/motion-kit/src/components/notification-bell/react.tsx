'use client';
import { useRef, type ButtonHTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createNotificationBell, type NotificationBellInstance } from './engine';

export interface NotificationBellProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** Unread count. A higher count than before rings the bell. */
  count?: number;
  /** The newest message: a new value rings the bell and shows it. */
  message?: string;
  label?: string;
  messageDuration?: number;
  max?: number;
  onOpen?: () => void;
  instanceRef?: MutableRefObject<NotificationBellInstance | null>;
}

/** <NotificationBell count={unread} message={latest} onOpen={openPanel} />. */
export function NotificationBell({ count = 0, message, label, messageDuration, max, onOpen, instanceRef, className, ...props }: NotificationBellProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const instance = useRef<NotificationBellInstance | null>(null);
  const open = useLatest(onOpen);
  const initial = useRef(count);
  useIsomorphicLayoutEffect(() => {
    const created = createNotificationBell(ref.current, { count: initial.current, label, messageDuration, max, onOpen: () => open.current?.() });
    instance.current = created;
    if (instanceRef) instanceRef.current = created;
    return () => {
      initial.current = created.count;
      created.destroy();
      instance.current = null;
      if (instanceRef) instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label, messageDuration, max]);
  const seen = useRef({ count, message });
  useIsomorphicLayoutEffect(() => {
    const bell = instance.current;
    if (!bell) return;
    const before = seen.current;
    seen.current = { count, message };
    const fresh = message !== undefined && message !== before.message;
    if (count > bell.count) {
      // One ring for the newest; the rest of the jump is set at once.
      bell.setCount(count - 1);
      bell.notify(fresh ? message : undefined);
    } else {
      bell.setCount(count);
      if (fresh && message) bell.notify(message);
    }
  }, [count, message]);
  return (
    <span ref={ref} className={['mk-notification-bell', className].filter(Boolean).join(' ')}>
      <button type="button" {...props} />
    </span>
  );
}
