# tabs

Un indicador se desliza hasta la pestaña elegida en 0.45 s con la curva signature. Si la lista hace scroll, centra la pestaña. Flechas (según orientación), Inicio y Fin cambian la selección.

Origen: Stepbro — PrettyTabs (`tabs`, `tabs-indicator` en el kit: `Flip.fit`, 0.45 s, `prettyTabsSlide`).

## Vanilla / Astro

```html
<div data-mk="tabs" class="mk-segmented">
  <button data-mk-tab aria-selected="true">Día</button>
  <button data-mk-tab>Semana</button>
  <button data-mk-tab>Mes</button>
  <span data-mk-indicator></span>
</div>
```

Escucha el cambio con `mk:tab` (`event.detail.index`, `event.detail.tab`). Sin `autoInit`: `createTabs(el, opciones)`.

## React

```tsx
const ref = useRef<HTMLDivElement>(null);
useTabs(ref, { onSelect: (i) => setView(views[i]) });
```

## Opciones

| Opción | Por defecto | Qué hace |
|---|---|---|
| `orientation` | `'horizontal'` | `'vertical'` usa ↑ ↓ y pone `aria-orientation` |
| `duration` | `.45` | Segundos del deslizamiento |
| `onSelect` | — | `(index, tab) => void` |

## Controles

`select(index)`, `index`, `destroy()`

La receta pone `role="tablist"`, `role="tab"`, `aria-selected` y `tabindex` y los restaura al destruirse. Con movimiento reducido el indicador salta sin deslizarse.
