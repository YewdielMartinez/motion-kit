# pagination

Paginación con ventana acotada de números, extremos y elipsis. Una píldora de acento se desliza bajo la página actual (.4 s, curva swing); cuando la ventana se mueve, los números que siguen se deslizan a su sitio nuevo y los nuevos entran con un pop desde un blur; las flechas hacen el press y se inclinan hacia su lado; al pasar, los botones se elevan.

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
