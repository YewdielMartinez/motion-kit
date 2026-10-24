# thumbnail-nav

Selector de categorías inspirado en la cápsula inferior de Ottografie: tres previews apilados, expansión 222×53→289×68 y panel accesible de enlaces. Es una adaptación contenida; no reproduce su transición de pantalla completa.

```html
<nav data-mk="thumbnail-nav" aria-label="Colecciones">
  <a data-mk-thumbnail-item aria-current="page" href="/campaigns"><img src="/campaigns.jpg" alt="" />Campañas</a>
  <a data-mk-thumbnail-item href="/editorial"><img src="/editorial.jpg" alt="" />Editorial</a>
</nav>
```

`createThumbnailNav(root, { index, label: 'Categoría', duration: .5, onSelect })` devuelve `open()`, `close()`, `toggle()`, `select(index)`, `index`, `expanded`, `destroy()`. Duración en segundos; panel GSAP `power3.out`, cierre .3 s por defecto. Emitimos `mk:select` cancelable con `{ index, item }`; cancelar evita también la navegación de ese click. Los enlaces conservan su destino. Usa botones si la selección cambia estado local. `data-mk-label` personaliza el nombre de una opción.

React: `useThumbnailNav(ref, options, deps)`. La receta administra los hijos mientras está montada; no cambies la lista durante ese intervalo. Flechas y Home/End mueven foco, Escape devuelve foco al disparador; Tab y click exterior cierran sin atrapar el foco. Las opciones `disabled` / `aria-disabled="true"` se omiten. Touch usa el mismo botón de apertura. Sin JS los enlaces siguen disponibles. Con movimiento reducido no hay animación. `destroy()` devuelve nodos/atributos originales y cancela listeners y tweens.

La cápsula se contiene en su padre por defecto. Añade `mk-thumbnail-nav--fixed` para fijarla abajo y controla `--mk-thumbnail-nav-surface`, `--mk-thumbnail-nav-color`. No contiene imágenes del sitio de referencia.
