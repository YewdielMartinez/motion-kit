# reflow

Cuando una lista cambia (ordenar, filtrar, añadir), los elementos viajan a su nuevo lugar con un resorte (0.62 s, razón .52) y los nuevos crecen desde 94 %.

Origen: Stepbro — task-layout (`layoutReflow`, `FA(.52)` en el kit).

## Vanilla / Astro

```html
<ul data-mk="reflow">
  <li data-mk-item data-flip-id="t1">…</li>
  <li data-mk-item data-flip-id="t2">…</li>
</ul>
```

```js
const reflow = createReflow(lista);
reflow.capture();      // antes de cambiar el DOM
reordenar(lista);      // tu cambio
reflow.play();         // después
```

`data-flip-id` estable empareja cada elemento con su posición anterior. No pongas los elementos en `position: absolute`.

## React

```tsx
const ref = useRef<HTMLUListElement>(null);
const reflow = useReflow(ref);
const sort = () => { reflow.current?.capture(); setItems(sorted); };
useLayoutEffect(() => reflow.current?.play(), [items]);
```

O `<FlipGroup>`, que hace la captura y la animación por ti.

## Opciones

| Opción | Por defecto | Qué hace |
|---|---|---|
| `selector` | `'[data-mk-item]'` | Elementos de la lista |
| `duration` | `.62` | Segundos del viaje |

## Controles

`capture()`, `play()`, `destroy()`

Con movimiento reducido los elementos cambian de sitio sin viajar.
