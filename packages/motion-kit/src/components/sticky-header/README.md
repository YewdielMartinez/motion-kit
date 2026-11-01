# Sticky header

An authored sticky surface continuously compacts inside a stable expanded-height slot. The reserved slot prevents content from jumping when its geometry changes.

```html
<div id="scroller" style="height:320px;overflow:auto">
  <header id="header">
    <div data-mk-sticky-surface>
      <div><h2 data-mk-sticky-title>Mi espacio</h2><p data-mk-sticky-subtitle>Todo lo que estás creando.</p></div>
      <button type="button">Nuevo</button>
    </div>
  </header>
  …content…
</div>
```

```ts
const header = createStickyHeader(document.querySelector('#header'), {
  scroller: document.querySelector('#scroller'), expandedHeight: 104, compactHeight: 64,
});
header.destroy();
```

Exports: `createStickyHeader`, `StickyHeaderOptions`, `StickyHeaderInstance`; React `StickyHeader`, `StickyHeaderProps`; elements `MkStickyHeaderElement`, `defineStickyHeader` (`mk-sticky-header`). CSS: `sticky-header.css` plus kit tokens/theme/fonts.

Options: `scroller` (element/selector, otherwise window), `expandedHeight` (104px), `compactHeight` (64px), `threshold` (8px), `range` (96px of scroll), `top` (sticky inset, 0px), `disabled` (holds expanded geometry; native child controls remain usable), `onChange(compact)`. Geometry follows scroll progress through the supplied range; `compact` changes at half range. The title shrinks and subtitle folds into a blur as radius, padding, height and tonal surface change.

Instance: `update()`, `setOptions(partial)`, readonly `compact`/`progress`, `destroy()`. `mk:change` carries `{compact,progress}` at compact-state crossings. Native links/buttons and focus order stay authored. Reduced motion applies geometry immediately. Destroy restores exact authored styles/attributes and removes listeners, animation frames, observers and animations.

React intentionally accepts children and renders the required surface wrapper; mark title/subtitle parts inside them. In Vanilla/elements, author `[data-mk-sticky-surface]` explicitly. The element accepts scalar option attributes and exposes `setOptions`, `update`, `compact` and `progress`; changing attributes preserves its instance.
