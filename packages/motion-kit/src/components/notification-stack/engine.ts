import { gsap, EASE, registerMotion } from '../../core/gsap';
import { createScope } from '../../core/scope';
import { reduced } from '../../core/reduced';
import { inert, type Instance } from '../../core/types';
import { blurIn, press, rollDigits } from '../../motion/micro';

export interface NotificationStackItem {
  id: string;
  title: string;
  description?: string;
  tone?: 'neutral' | 'success' | 'error' | 'info';
  /** Milliseconds; zero keeps the notification until dismissed. */
  duration?: number;
  dismissible?: boolean;
  action?: { label: string; onClick?: () => void };
}
export type NotificationStackDirection = 'down' | 'up' | 'side';
export interface NotificationStackOptions {
  items?: NotificationStackItem[];
  expanded?: boolean;
  /** Where the deck opens: below its front card (default), above it, or into a sideways strip. */
  direction?: NotificationStackDirection;
  duration?: number;
  disabled?: boolean;
  label?: string;
  labels?: { expand?: string; collapse?: string; dismiss?: string; empty?: string };
  onDismiss?: (id: string) => void;
  onAction?: (id: string) => void;
  onExpandedChange?: (expanded: boolean) => void;
}
export interface NotificationStackInstance extends Instance {
  push(item: NotificationStackItem): void;
  dismiss(id: string): void;
  clear(): void;
  expand(): void;
  collapse(): void;
  toggle(): void;
  setOptions(options: Partial<NotificationStackOptions>): void;
  readonly items: readonly NotificationStackItem[];
  readonly expanded: boolean;
}
interface Entry { item: NotificationStackItem; card: HTMLElement; remaining: number; started: number; timer?: ReturnType<typeof setTimeout>; }
let sequence = 0;

/** An isolated notification deck. It deliberately does not subscribe to the global toast store. */
export function createNotificationStack(root: HTMLElement | null, options: NotificationStackOptions = {}): NotificationStackInstance {
  if (!root) return inert({ push() {}, dismiss() {}, clear() {}, expand() {}, collapse() {}, toggle() {}, setOptions() {}, items: [], expanded: false });
  registerMotion();
  const scope = createScope();
  let opts = { ...options };
  let expanded = options.expanded ?? false;
  let hovered = false;
  let focused = false;
  let inviting = false;
  let resize: ResizeObserver | null = null;
  const heights = new WeakMap<HTMLElement, number>();
  const original = [...root.childNodes];
  const entries = new Map<string, Entry>();
  const animations = new Set<gsap.core.Animation>();
  const track = (animation: gsap.core.Animation | null) => {
    // Keep an active set rather than retaining every dismissed card's timeline.
    for (const prior of animations) if (prior.totalProgress() === 1 || !prior.parent) animations.delete(prior);
    if (animation) animations.add(animation);
  };
  const deck = document.createElement('div');
  deck.className = 'mk-notification-stack__deck';
  deck.id = `mk-notifications-${++sequence}`;
  const empty = document.createElement('p');
  empty.className = 'mk-notification-stack__empty';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'mk-notification-stack__toggle';
  toggle.setAttribute('aria-controls', deck.id);
  const count = document.createElement('span');
  const toggleText = document.createElement('span');
  const chevron = document.createElement('span');
  chevron.className = 'mk-notification-stack__chevron';
  chevron.setAttribute('aria-hidden', 'true');
  chevron.innerHTML = '<svg viewBox="0 0 16 16"><path d="m4 6 4 4 4-4"/></svg>';
  toggle.append(count, toggleText, chevron);
  const live = document.createElement('span');
  live.className = 'mk-sr-only';
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  root.replaceChildren(deck, empty, toggle, live);
  scope.attr(root, 'class', `${root.className} mk-notification-stack`.trim());
  scope.attr(root, 'data-mk-ready', '');
  scope.attr(root, 'role', 'region');
  const pause = (entry: Entry) => {
    if (entry.timer !== undefined) {
      clearTimeout(entry.timer);
      entry.timer = undefined;
      entry.remaining = Math.max(0, entry.remaining - (Date.now() - entry.started));
    }
  };
  const paused = () => hovered || focused || opts.disabled || document.hidden;
  const start = (entry: Entry) => {
    if (paused() || entry.remaining === Infinity || entry.timer !== undefined) return;
    entry.started = Date.now();
    entry.timer = setTimeout(() => dismiss(entry.item.id), entry.remaining);
  };
  const syncTimers = () => entries.forEach((entry) => paused() ? pause(entry) : start(entry));
  const duration = (item: NotificationStackItem) => {
    const ms = item.duration ?? opts.duration ?? 6000;
    return Number.isFinite(ms) && ms > 0 ? ms : Infinity;
  };
  // `motion` marks an explicit open/close: the deck fans out card by card, newly
  // revealed cards clear their blur and their content follows the same cadence.
  const layout = (motion?: 'expand' | 'collapse') => {
    if (scope.disposed) return;
    const cards = [...entries.values()].reverse();
    const direction: NotificationStackDirection = opts.direction === 'up' || opts.direction === 'side' ? opts.direction : 'down';
    // Set first: the direction changes card anchoring and width before they are measured.
    scope.attr(root, 'data-mk-direction', direction);
    scope.attr(root, 'data-mk-expandable', !expanded && cards.length > 1 && !opts.disabled ? '' : null);
    // Hovering a closed deck spreads its peeks a little, inviting the click that opens it.
    const peek = inviting && !expanded && !reduced() ? 18 : 12;
    cards.forEach((entry, index) => {
      const visible = expanded || index === 0;
      // Covered cards are decorative peeks; their controls are never focusable.
      entry.card.inert = !visible || !!opts.disabled;
      entry.card.setAttribute('aria-hidden', String(!visible));
      entry.card.toggleAttribute('data-mk-peek', !visible);
    });
    // Peeks take the front card's outline, so only their surface shows beneath it.
    if (cards[0]) deck.style.setProperty('--mk-stack-front', `${cards[0].card.offsetHeight}px`);
    let offset = 0;
    let tallest = 0;
    cards.forEach((entry, index) => {
      entry.card.style.zIndex = String(cards.length - index);
      const layer = Math.min(index, 3);
      let x = 0, y = 0;
      if (expanded) {
        if (direction === 'side') x = offset; else y = direction === 'up' ? -offset : offset;
        offset += direction === 'side' ? entry.card.offsetWidth + 12 : entry.card.offsetHeight + 8;
      } else if (direction === 'side') x = layer * peek;
      else y = (direction === 'up' ? -1 : 1) * layer * peek;
      tallest = Math.max(tallest, entry.card.offsetHeight);
      const delay = reduced() ? 0 : motion === 'expand' ? index * .05 : motion === 'collapse' ? Math.max(0, cards.length - 1 - index) * .03 : 0;
      entry.card.style.setProperty('--mk-stack-delay', `${delay}s`);
      track(gsap.to(entry.card, { x, y, scale: expanded ? 1 : Math.max(.84, 1 - index * .045), opacity: expanded || index < 3 ? 1 : 0, duration: reduced() ? 0 : .45, delay, ease: EASE.swatch, overwrite: 'auto' }));
      if (motion === 'expand' && index > 0 && !reduced()) track(gsap.fromTo(entry.card, { filter: 'blur(6px)' }, { filter: 'blur(0px)', duration: .4, delay, ease: 'power2.out', clearProps: 'filter' }));
    });
    const front = cards[0]?.card.offsetHeight || 100;
    const height = !cards.length ? 0 : direction === 'side' ? expanded ? tallest : front : expanded ? offset - 8 : front + Math.min(cards.length - 1, 2) * peek;
    if (!expanded && direction === 'side' && deck.scrollLeft) deck.scrollTo({ left: 0, behavior: reduced() ? 'auto' : 'smooth' });
    track(gsap.to(deck, { height, duration: reduced() ? 0 : .4, ease: EASE.signature, overwrite: 'auto' }));
    empty.hidden = cards.length > 0;
    empty.textContent = opts.labels?.empty ?? 'Todo al día. No hay notificaciones.';
    toggle.hidden = cards.length < 2;
    toggle.disabled = !!opts.disabled;
    toggle.setAttribute('aria-expanded', String(expanded));
    const toggleLabel = expanded ? opts.labels?.collapse ?? 'Recoger' : opts.labels?.expand ?? 'Ver todas';
    if (toggleText.textContent !== toggleLabel) {
      toggleText.textContent = toggleLabel;
      if (motion) track(blurIn(toggleText, { from: 'soft', duration: .25 }));
    }
    track(rollDigits(count, String(cards.length)));
    scope.attr(root, 'aria-label', opts.label ?? 'Notificaciones');
    scope.attr(root, 'data-mk-expanded', String(expanded));
    scope.attr(root, 'data-mk-disabled', opts.disabled ? '' : null);
  };
  const dismiss = (id: string) => {
    if (scope.disposed || opts.disabled) return;
    const entry = entries.get(id);
    if (!entry) return;
    pause(entry);
    resize?.unobserve(entry.card);
    const hadFocus = entry.card.contains(document.activeElement);
    entries.delete(id);
    if (hadFocus) {
      const next = [...entries.values()].reverse()[0];
      const target = next?.card.querySelector<HTMLButtonElement>('button');
      if (target) { next!.card.inert = false; target.focus(); }
      else { root.setAttribute('tabindex', '-1'); root.focus(); }
    }
    gsap.killTweensOf(entry.card);
    entry.card.inert = true;
    entry.card.setAttribute('aria-hidden', 'true');
    if (reduced()) entry.card.remove();
    else track(gsap.to(entry.card, { y: '-=18', scale: .94, opacity: 0, filter: 'blur(8px)', duration: .23, ease: EASE.close, onComplete: () => entry.card.remove() }));
    layout();
    opts.onDismiss?.(id);
    root.dispatchEvent(new CustomEvent('mk:dismiss', { bubbles: true, detail: { id } }));
  };
  const build = (item: NotificationStackItem): Entry => {
    const card = document.createElement('article');
    card.className = 'mk-notification-stack__card';
    card.dataset.mkNotification = item.id;
    card.dataset.mkTone = item.tone ?? 'neutral';
    const mark = document.createElement('span');
    mark.className = 'mk-notification-stack__mark';
    mark.setAttribute('aria-hidden', 'true');
    mark.textContent = item.tone === 'success' ? '✓' : item.tone === 'error' ? '!' : '↗';
    const body = document.createElement('div');
    body.className = 'mk-notification-stack__body';
    const title = document.createElement('strong');
    title.textContent = item.title;
    body.append(title);
    if (item.description) { const description = document.createElement('p'); description.textContent = item.description; body.append(description); }
    if (item.action) {
      const action = document.createElement('button');
      action.type = 'button';
      action.className = 'mk-notification-stack__action';
      action.dataset.mkNotificationAction = item.id;
      action.textContent = item.action.label;
      action.disabled = !!opts.disabled;
      body.append(action);
    }
    card.append(mark, body);
    if (item.dismissible !== false) {
      const close = document.createElement('button');
      close.type = 'button';
      close.className = 'mk-notification-stack__dismiss';
      close.dataset.mkNotificationDismiss = item.id;
      close.setAttribute('aria-label', `${opts.labels?.dismiss ?? 'Cerrar'}: ${item.title}`);
      close.textContent = '×';
      close.disabled = !!opts.disabled;
      card.append(close);
    }
    return { item: { ...item }, card, remaining: duration(item), started: 0 };
  };
  const push = (item: NotificationStackItem) => {
    if (scope.disposed || !item.id || entries.has(item.id)) return;
    const entry = build(item);
    entries.set(item.id, entry);
    deck.append(entry.card);
    resize?.observe(entry.card);
    layout();
    track(blurIn(entry.card, { from: 'pop', duration: .35 }));
    live.textContent = `${item.title}${item.description ? `. ${item.description}` : ''}`;
    start(entry);
  };
  const setExpanded = (next: boolean, notify = true, allowDisabled = false) => {
    if (scope.disposed || expanded === next || (opts.disabled && !allowDisabled)) return;
    // Collapsing while a covered card owns focus returns to the disclosure.
    if (!next && [...entries.values()].slice(0, -1).some((entry) => entry.card.contains(document.activeElement))) {
      if (opts.disabled) { root.tabIndex = -1; root.focus(); }
      else toggle.focus();
    }
    expanded = next;
    layout(next ? 'expand' : 'collapse');
    if (notify) {
      opts.onExpandedChange?.(expanded);
      root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { expanded } }));
    }
  };
  scope.attr(root, 'tabindex', root.getAttribute('tabindex'));
  scope.on(root, 'pointerenter', () => { hovered = true; syncTimers(); });
  scope.on(root, 'pointerleave', () => { hovered = false; syncTimers(); });
  scope.on(root, 'focusin', () => { focused = true; syncTimers(); });
  scope.on(root, 'focusout', (event) => { focused = root.contains(event.relatedTarget as Node | null); syncTimers(); });
  scope.on(document, 'visibilitychange', syncTimers);
  scope.on(deck, 'pointerenter', () => { inviting = true; if (!expanded && entries.size > 1) layout(); });
  scope.on(deck, 'pointerleave', () => { inviting = false; if (!expanded && entries.size > 1) layout(); });
  scope.on(root, 'click', (event) => {
    if (opts.disabled) return;
    // The closed deck is itself a way in; the toggle stays the keyboard path.
    if (!expanded && entries.size > 1 && deck.contains(event.target as Node) && !(event.target as Element).closest('button')) { setExpanded(true); return; }
    const button = (event.target as Element).closest<HTMLButtonElement>('button');
    if (!button || !root.contains(button) || button.disabled) return;
    track(press(button));
    if (button === toggle) setExpanded(!expanded);
    else if (button.dataset.mkNotificationDismiss) dismiss(button.dataset.mkNotificationDismiss);
    else if (button.dataset.mkNotificationAction) {
      const id = button.dataset.mkNotificationAction;
      entries.get(id)?.item.action?.onClick?.();
      opts.onAction?.(id);
      dismiss(id);
    }
  });
  if (typeof ResizeObserver === 'function') {
    resize = scope.observe(new ResizeObserver((records) => {
      let changed = false;
      for (const record of records) {
        const card = record.target as HTMLElement;
        if (heights.get(card) !== card.offsetHeight) { heights.set(card, card.offsetHeight); changed = true; }
      }
      if (changed) layout();
    }));
  }
  // Card heights, rather than deck height, trigger reflow on responsive changes.
  scope.on(window, 'resize', () => layout(), { passive: true });
  const setOptions = (next: Partial<NotificationStackOptions>) => {
    if (scope.disposed) return;
    opts = { ...opts, ...next };
    if (next.items) {
      const ids = new Set(next.items.map((item) => item.id));
      for (const [id, entry] of entries) if (!ids.has(id)) {
        pause(entry);
        resize?.unobserve(entry.card);
        if (entry.card.contains(document.activeElement)) { root.setAttribute('tabindex', '-1'); root.focus(); }
        gsap.killTweensOf(entry.card); entry.card.remove(); entries.delete(id);
      }
      for (const item of next.items) {
        const existing = entries.get(item.id);
        if (!existing) { push(item); continue; }
        // Updating copy preserves the remaining lifetime of a notification.
        const replacement = build(item);
        if (existing.card.contains(document.activeElement)) { root.setAttribute('tabindex', '-1'); root.focus(); }
        pause(existing);
        replacement.remaining = existing.remaining;
        existing.card.replaceWith(replacement.card);
        gsap.killTweensOf(existing.card);
        entries.set(item.id, replacement);
        resize?.unobserve(existing.card);
        resize?.observe(replacement.card);
      }
      const ordered = next.items.map((item) => entries.get(item.id)).filter((entry): entry is Entry => !!entry);
      entries.clear();
      for (const entry of ordered) { entries.set(entry.item.id, entry); deck.append(entry.card); }
    }
    if (next.expanded !== undefined) setExpanded(next.expanded, false, true);
    for (const entry of entries.values()) entry.card.querySelectorAll<HTMLButtonElement>('button').forEach((button) => {
      button.disabled = !!opts.disabled;
      if (button.hasAttribute('data-mk-notification-dismiss')) button.setAttribute('aria-label', `${opts.labels?.dismiss ?? 'Cerrar'}: ${entry.item.title}`);
    });
    layout(); syncTimers();
  };
  for (const item of options.items ?? []) push(item);
  layout();
  return {
    push, dismiss, clear() { for (const id of [...entries.keys()]) dismiss(id); },
    expand: () => setExpanded(true), collapse: () => setExpanded(false), toggle: () => setExpanded(!expanded), setOptions,
    get items() { return [...entries.values()].map((entry) => ({ ...entry.item })); },
    get expanded() { return expanded; },
    destroy() { if (scope.disposed) return; entries.forEach(pause); animations.forEach((animation) => animation.kill()); gsap.killTweensOf([...root.querySelectorAll('*')]); scope.dispose(); root.replaceChildren(...original); },
  };
}
