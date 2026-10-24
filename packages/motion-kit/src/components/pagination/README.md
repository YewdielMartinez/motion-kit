# pagination

Paginación con ventana acotada de números, extremos, elipsis y respuesta de elevación/presión.

```html
<mk-pagination class="mk-pagination" total-pages="30" page="4" role="navigation" aria-label="Artículos">
  <button type="button" data-mk-pagination-previous aria-label="Página anterior">←</button>
  <span data-mk-pagination-pages></span>
  <button type="button" data-mk-pagination-next aria-label="Página siguiente">→</button>
</mk-pagination>
```

`defineElements()`, `createPagination(root, options)`, o `<Pagination totalPages={30} page={page} onChange={setPage} />`.

Opciones: `totalPages=10`, `page=1`, `siblings=1` (0…10), `pageLabel(n)`, `onChange(n)`. Total mínimo 1. API: `setPage(n, notify=true)`, `setTotalPages(n)`, `page`, `totalPages`, `destroy()`. `mk:change` lleva `{page,totalPages}`. Los cambios del total acotan la página y conservan el foco.

Flechas izquierda/derecha, Home y End cambian la selección; botones nativos y aria-current=page. La aplicación decide cómo cargar los resultados. Sin animación con movimiento reducido.
