# Notification stack

A local notification deck with overlapping tonal cards, explicit expand/collapse, actions, dismissal and pausable durations. It is independent of the global `toast` store, so several decks can coexist.

```ts
import { createNotificationStack } from '@yewdiel21/motion-kit';
const stack = createNotificationStack(document.querySelector('#notifications'), {
  items: [{ id: 'saved', title: 'Cambios guardados', tone: 'success', duration: 0 }],
});
stack.push({ id: 'review', title: 'Versión lista', duration: 6000, action: { label: 'Revisar', onClick: openReview } });
stack.expand();
// On unmount:
stack.destroy();
```

Exports: `createNotificationStack`, `NotificationStackItem`, `NotificationStackOptions`, `NotificationStackInstance`; React `NotificationStack`, `NotificationStackProps`; elements `MkNotificationStackElement`, `defineNotificationStack` (`mk-notification-stack`). CSS: `notification-stack.css` plus the kit tokens/theme/fonts.

Options: `items`, `expanded`, `direction` (`down` default, `up` or `side`), `duration` (milliseconds, default 6000, zero persists), `disabled`, `label`, `labels` (`expand`, `collapse`, `dismiss`, `empty`), `onDismiss(id)`, `onAction(id)`, `onExpandedChange(expanded)`. Items have `id`, `title`, optional `description`, `tone`, `duration`, `dismissible`, `action: {label,onClick?}`. IDs are unique; pushing an existing ID is ignored. `items` lists oldest first. `setOptions({items})` replaces data while preserving the remaining lifetime of matching IDs.

`direction: 'up'` rests the cards on the deck's floor and grows above the front card (anchor its container to the bottom, for example with `flex-direction: column-reverse`); `'side'` peeks at the right edge and opens into a strip that scrolls sideways. A click on a closed deck opens it, and hovering spreads its peeks to invite that click; the toggle remains the keyboard path. Opening fans the cards out one by one as their blur clears.

Instance: `push(item)`, `dismiss(id)`, `clear()`, `expand()`, `collapse()`, `toggle()`, `setOptions(partial)`, readonly `items`/`expanded`, `destroy()`. Events: `mk:dismiss` `{id}` and `mk:change` `{expanded}`. Hover, focus, document visibility and disabled state pause timers. Covered cards are inert until expanded. Dismissal moves focus to a surviving control or the region. Reduced motion applies the same state immediately.

React owns an empty host; pass `items`, never children or HTML. `instanceRef` exposes the engine for `push`. An element accepts JSON `items`/`labels` and the other scalar options as attributes; `push`, `items` and `setOptions` also work as properties/methods. Attribute updates retain the live engine.
