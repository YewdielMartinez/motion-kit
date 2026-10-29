# image-preview

Visor de imágenes tipo diálogo: las miniaturas `[data-mk-image]` abren un `<dialog>` modal donde la imagen crece desde su miniatura (0.7 s, curva firma; el radio de la miniatura pasa a 24 px) sobre un fondo oscuro desenfocado. Anterior/siguiente (botones, flechas o deslizar) entran con desplazamiento y blur, y el contador rueda. Doble clic o doble toque hace zoom ×2 donde apuntas y arrastrar lo mueve. Arrastrar hacia abajo, Escape o cerrar devuelven la imagen a su miniatura y el foco a ella.

```html
<mk-image-preview class="mk-image-preview">
  <button data-mk-image data-mk-src="/big/1.jpg" data-mk-caption="Atardecer"><img src="/thumb/1.jpg" alt="Atardecer en la sierra"></button>
  <button data-mk-image data-mk-src="/big/2.jpg"><img src="/thumb/2.jpg" alt="Lago"></button>
</mk-image-preview>
```

`defineElements()`, `createImagePreview(root, options)` o `<ImagePreview images={[{ src, thumb, alt, caption }]} />`. La imagen grande sale de `data-mk-src`, el `href` o el `src` de la miniatura; el pie, de `data-mk-caption`.

Opciones: `labels {close, prev, next, dialog}`, `loop=true`, `onChange(index)`, `onOpenChange(open)`. API: `open(index)`, `close()`, `next()`, `prev()`, `isOpen`, `index`, `destroy()`. Eventos `mk:open`, `mk:change` `{index, previous}` y `mk:close`. Miniaturas que no son botones reciben `tabindex` y `role="button"` (Enter o Espacio abren).

Movimiento reducido: abre, cambia y cierra sin crecimiento ni deslizamientos.
