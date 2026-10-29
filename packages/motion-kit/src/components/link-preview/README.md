# link-preview

Tarjeta de enlace con miniatura (o la inicial del dominio), sitio, título y descripción alrededor de un enlace real; o un enlace que previsualiza esa tarjeta en un [hover-card](../hover-card/README.md) al señalar, enfocar o tocar. La app suministra los metadatos: no se descarga nada ni depende de un backend.

```html
<mk-link-preview class="mk-link-preview"
  url="https://example.com/guia" title="Guía de movimiento" description="Curvas, duraciones y cuándo no animar."
  image="/thumbs/guia.jpg" site-name="Motion Kit"></mk-link-preview>

<p>Lee la <mk-link-preview class="mk-link-preview" variant="hover" label="guía de movimiento" url="https://example.com/guia" title="Guía de movimiento"></mk-link-preview>.</p>
```

`defineElements()`, `createLinkPreview(root, options)` o `<LinkPreview url="…" title="…" description="…" image="…" siteName="…" variant="hover" label="guía" />`.

Opciones: `url`, `title`, `description`, `image`, `imageAlt` (por defecto decorativa), `siteName`, `variant='card'|'row'|'hover'` (`row`: miniatura al lado del texto), `label` (texto del enlace en hover), `target` (`_blank` añade `rel="noopener noreferrer"`) y, en hover, `openDelay`, `closeDelay`, `placement`, `onOpenChange`. API: `href` (el enlace usado o `null`), `hoverCard`, `destroy()`. Utilidades: `safeHref(url)`, `safeImage(url)`, `linkDomain(href)`.

Los enlaces aceptan sólo http(s) y rutas relativas: `javascript:`, `data:` u otros esquemas (también con espacios o saltos intercalados) dejan una tarjeta sin enlace. Las imágenes aceptan http(s), relativas, `blob:` y `data:image/…`. Todos los textos se insertan como texto. Si la miniatura falla, se oculta y queda la inicial (`data-mk-image="error"`); después de `destroy()` no hay listeners que cambien nada.

Con root vacío el motor crea el marcado y lo quita al destruir; con marcado propio (`[data-mk-link-card]`, `img[data-mk-link-image]`, `[data-mk-hover-trigger]` + `[data-mk-hover-panel]`) sólo añade el comportamiento. La tarjeta sigue a Melon Mind: imagen 16:9 con 8px de margen, inicial del sitio, título a dos líneas, descripción y un botón redondo que gira al señalar; en hover, la tarjeta va dentro del cristal inverso. Variables: `--mk-link-radius` (24px), `--mk-link-thumb` (5.5rem). Movimiento reducido quita la escala al pulsar y el giro.
