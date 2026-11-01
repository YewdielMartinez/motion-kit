# Scroll preview dock

Section links with thumbnails, a travelling selected pill and an adjacent hover/focus preview. Selection follows the actual scroll position in the supplied scroller.

```ts
const dock = createScrollPreviewDock(document.querySelector('#dock'), {
  scroller: document.querySelector('#story'),
  offset: 12,
  items: [
    { id: 'idea', label: 'La idea', description: 'Un punto de partida', thumbnail: '/idea.webp' },
    { id: 'shape', label: 'La forma', thumbnail: '/shape.webp' },
  ],
});
dock.select('shape');
dock.destroy();
```

Exports: `createScrollPreviewDock`, `ScrollPreviewDockItem`, `ScrollPreviewDockOptions`, `ScrollPreviewDockInstance`; React `ScrollPreviewDock`, `ScrollPreviewDockProps`; elements `MkScrollPreviewDockElement`, `defineScrollPreviewDock` (`mk-scroll-preview-dock`). CSS: `scroll-preview-dock.css` plus kit tokens/theme/fonts.

Options: `items`, `scroller` (element/selector, otherwise window), `offset` (pixels), `label`, `disabled`, `onChange(id)`. Each item has `id`, `label`, optional `description`, `thumbnail`, `section` (element/selector, defaults to the element with that ID), `disabled`. Give each target section a real `id` to preserve native fragment-link behavior. Missing sections leave a working native link and do not initiate scripted scrolling.

Instance: `select(id)`, `update()`, `setOptions(partial)`, readonly `value`, `destroy()`. `mk:change` emits `{value}` for the tracked section. Hover/focus changes only the preview. ArrowLeft/ArrowRight and Home/End move focus among enabled links; normal Tab/Enter and modified link clicks retain native semantics. Wheel/touch interrupts scripted scrolling. Reduced motion jumps immediately.

React owns an empty host and accepts data through `items`, with optional `instanceRef`; children/HTML are ignored at runtime. An element accepts JSON `items`, scalar attributes and `setOptions`, `items`, `select`/`update` methods. Updates retain the engine and restore focus to a surviving link. Destroy removes listeners, pending animation frames and scroll tweens, restoring authored content.
