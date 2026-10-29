# star-rating

Valoración con estrellas sobre radios nativos (flechas del teclado y formularios incluidos). Al señalar, las estrellas se previsualizan en cascada de 20 ms; al elegir, la estrella rebota desde 1.4 con curva elástica, salta un destello y la etiqueta («Excelente») cambia con blur. `allowClear` permite quitar la valoración pulsando la estrella elegida. `readonly` dibuja un valor fijo (con fracciones) como imagen con su valor de nombre.

```html
<mk-star-rating class="mk-star-rating" name="valoracion" value="4" allow-clear></mk-star-rating>
<mk-star-rating class="mk-star-rating" readonly value="4.5"></mk-star-rating>
```

`defineElements()`, `createStarRating(root, options)` o `<StarRating value={stars} onChange={setStars} />` (con `value` es controlado; `defaultValue` si no).

Opciones: `max=5`, `value=0`, `name` (formulario), `label='Valoración'`, `labels` (un texto por estrella; por defecto Mala → Excelente), `readonly`, `allowClear`, `disabled`, `onChange(value)`. API: `setValue(n, notify=false)`, `value`, `destroy()`. Evento `mk:change` con `{value}`.

Variables: `--mk-star-size` (2rem), `--mk-star-color` (#f5b301), `--mk-star-empty`. Movimiento reducido: sin rebote, cascada ni destello.
