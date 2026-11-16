# data-table

Tabla avanzada con ordenamiento, búsqueda, filtros, selección, paginación, acciones por fila y columnas configurables. Al ordenar, las filas se deslizan a su nuevo lugar (el resorte de layout del kit, .62 s) y la flecha del encabezado gira. La búsqueda resalta lo que coincide (sin importar tildes ni mayúsculas) y las filas que quedan se reacomodan juntas. Los filtros usan `filter-builder` dentro de un panel que crece desde su botón: la tabla responde mientras editas y una frase dice qué está filtrado («Estado es Enviado y Monto mayor que 500»).

Las casillas se dibujan solas y hacen pop; la del encabezado queda a medias cuando solo hay algunas filas elegidas. Una fila elegida se tiñe apenas y lleva un borde de acento a la izquierda, sin tapar sus datos. Al elegir filas, la barra con el conteo (que rueda) y las acciones masivas aparece con un blur en el lugar de la barra de herramientas, así nunca cubre filas, y ofrece elegir todos los resultados cuando la página entera está marcada. Al cambiar de página, las filas entran por el lado hacia el que vas; si la tabla cabe en su panel, el desborde se oculta mientras viajan para que no parpadee una barra de desplazamiento (si ya es más ancha, aparecen con un fundido). Las filas eliminadas salen deslizándose y las demás cierran el hueco. Mientras carga hay *skeletons* que brillan, y sin nada que mostrar aparece un estado vacío que explica por qué y ofrece limpiar los filtros.

## HTML / Astro

```html
<mk-data-table class="mk-data-table" selectable page-size="10" sort="monto:desc" caption="Pedidos"
  columns='[{"key":"cliente","label":"Cliente"},
            {"key":"monto","label":"Monto","type":"number"},
            {"key":"fecha","label":"Fecha","type":"date"},
            {"key":"estado","label":"Estado","type":"select","options":[{"value":"nuevo","label":"Nuevo"},{"value":"enviado","label":"Enviado"}]}]'
  rows='[{"id":1,"cliente":"Ana Gómez","monto":1240,"fecha":"2026-10-28","estado":"nuevo"}]'
  actions='[{"id":"ver","label":"Ver pedido"},{"id":"cancelar","label":"Cancelar","danger":true}]'
  bulk-actions='[{"id":"exportar","label":"Exportar"}]'></mk-data-table>

<script>
  const table = document.querySelector('mk-data-table');
  table.addEventListener('mk:action', (event) => console.log(event.detail.action, event.detail.row));
</script>
```

Con JavaScript, `createDataTable(root, opciones)` acepta además `format` y `render` en cada columna.

## React

```tsx
const table = useRef<DataTableHandle<Pedido>>(null);

<DataTable
  ref={table}
  columns={columnas}
  rows={pedidos}
  selectable
  actions={[{ id: 'cancelar', label: 'Cancelar', danger: true }]}
  onAction={(accion, pedido) => accion === 'cancelar' && table.current?.removeRows([pedido.id])}
  bulkActions={[{ id: 'exportar', label: 'Exportar' }]}
  onBulkAction={(accion, filas) => exportar(filas)}
/>;
```

Unas `rows` nuevas entran en su sitio y se conservan el orden, los filtros y la selección. Las celdas son texto (`format`) o se dibujan con `render(valor, fila, celda)`.

## Columnas

`{ key, label, type?, options?, sortable?, filterable?, searchable?, hidden?, hideable?, align?, width?, format?, render?, value? }`. `type`: `text`, `number`, `date`, `boolean` o `select` (decide cómo se ordena, se filtra y se escribe: números y fechas en el idioma de la página, «Sí»/«No», la etiqueta de la opción). Los números se alinean a la derecha.

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `columns` | `columns` (JSON) | `[]` | Las columnas. |
| `rows` | `rows` (JSON) | `[]` | Las filas. |
| `rowKey` | `row-key` | `'id'` | Clave (o función) del id de cada fila. |
| `caption` | `caption` | `'Tabla'` | Nombre accesible. |
| `pageSize` | `page-size` | `10` | Filas por página (`0`: todas). |
| `pageSizes` | `page-sizes` (JSON) | `[10, 25, 50]` | Opciones del menú «Filas» (un botón que abre un menú como Filtros y Columnas, con la opción actual marcada). |
| `selectable` | `selectable` | `false` | Casillas para elegir filas. |
| `search` | `search` | `true` | Campo de búsqueda (un texto es su marcador). |
| `filters` | `filters` | `true` | Botón «Filtros» con `filter-builder`. |
| `filter` | — | vacío | Filtro inicial. |
| `columnsMenu` | `columns-menu` | `true` | Botón «Columnas» para mostrar y ocultar. |
| `actions` | `actions` (JSON) | — | Menú de cada fila: `{ id, label, danger? }[]`. |
| `bulkActions` | `bulk-actions` (JSON) | — | Botones de la barra de selección. |
| `sort` | `sort` (`clave` o `clave:desc`) | sin orden | Orden inicial. |
| `loading` | `loading` | `false` | *Skeletons* mientras carga. |
| `emptyTitle` / `emptyDescription` | `empty-title` / `empty-description` | — | Textos sin filas. |
| `density` | `density` | `'regular'` | Alto de filas y encabezado: `'compact'` (2.25 rem), `'regular'` (3 rem) o `'spacious'` (3.75 rem). Cambia en vivo. |
| `striped` | `striped` | `false` | Una de cada dos filas sobre una banda suave (el hover y la fila elegida se pintan encima). |
| `dividers` | `dividers="false"` | `true` | Las líneas entre filas; apagadas, siguen en su sitio pero transparentes (nada se mueve). |
| `labels` | `labels` (JSON) | español | Todos los textos fijos (ver abajo). Cambia en vivo, sin perder orden, página ni selección. |
| `onSortChange`, `onSelectionChange(ids, filas)`, `onAction(accion, fila)`, `onBulkAction(accion, filas)`, `onPageChange(pagina)`, `onFilterChange(filtro, busqueda)` | — | — | Cada cambio. |
| `onRender(tbody)` | — | — | Después de dibujar las filas (lo usa `editable-table`). |

## API y eventos

`setDensity`, `setStriped`, `setDividers`, `setLabels(textos)`, `setRows`, `updateRow(id, cambios)`, `removeRows(ids)`, `setLoading`, `sortBy(clave | null, direccion)`, `setPage`, `setPageSize`, `setQuery`, `setFilter`, `setColumnVisible(clave, visible)`, `select(ids)`, `rowOf(id)`, `cellOf(id, clave)`, `refresh()`, `idOf(fila)`, y `rows`, `results`, `page`, `pageCount`, `selection`, `sort`, `query`, `filter`, `columns`, `body`, `destroy()`. Eventos `mk:sort`, `mk:select`, `mk:action`, `mk:bulk-action`, `mk:page` y `mk:filter`.

## Textos (`labels`)

Todo texto fijo sale de `labels` (con los valores en español por defecto), para otro idioma o para otra voz. Las marcas `{nombre}` se reemplazan.

```html
<mk-data-table labels='{"filters":"Filters","columns":"Columns","rows":"Rows","range":"{from}–{to} of {total}","yes":"Yes","no":"No"}' ...></mk-data-table>
```

`search` (nombre accesible del campo), `searchPlaceholder`, `filters`, `columns`, `columnsTitle`, `clearFilters`, `table`, `scrollable` (`{caption}`), `rows`, `rowsPerPage`, `rowsPerPageValue` (`{size}`), `pages`, `previousPage`, `nextPage`, `bulkActions`, `clearSelection`, `selectPage`, `selectRow` (`{name}`), `rowFallback` (`{n}`), `actions`, `rowActions` (`{name}`), `rowMenu`, `yes`, `no`, `noResults`, `noResultsHint`, `clearAll`, `noData`, `noDataHint`, `range` (`{from}`, `{to}`, `{total}`), `zeroResults`, `pageOf` (`{page}`, `{pages}`), `selectedOne`, `selectedMany`, `selectAll` (`{total}`) y los anuncios `selectionOne`, `selectionMany` (`{count}`), `selectionNone`, `sorted` (`{column}`, `{direction}`), `ascending`, `descending`, `unsorted`, `pageStatus`, `resultOne`, `resultMany`, `removedOne`, `removedMany`, `columnShown`, `columnHidden` (`{label}`). Los textos de dentro del panel de filtros son de `filter-builder`. Las opciones `search` (texto), `caption`, `emptyTitle` y `emptyDescription` mandan sobre su etiqueta.

## Personalización

Cada variable se escribe en la tabla, en un contenedor o en `:root`; si no existe, el valor por defecto es el de hoy y los colores siguen los temas.

| Variable | Por defecto | Qué cambia |
|---|---|---|
| `--mk-dt-max-height` | `none` | Alto máximo antes de desplazarse dentro (encabezado fijo). |
| `--mk-dt-gap` | `0.75rem` | Espacio entre barra, tabla y pie. |
| `--mk-dt-font-size` / `--mk-dt-color` | `0.875rem` / `var(--mk-text)` | Tamaño y color del texto. |
| `--mk-dt-control-height` / `--mk-dt-control-radius` | `2.5rem` / `12px` | Alto y radio del buscador, botones y barra de selección. |
| `--mk-dt-search-bg` / `--mk-dt-search-color` | `var(--mk-surface-3)` / `var(--mk-muted)` | Fondo y color del buscador. |
| `--mk-dt-tool-bg` / `--mk-dt-tool-hover-bg` / `--mk-dt-tool-border` | `surface-1` / `surface-2` / `outline-soft` | Botones de la barra y del pie. |
| `--mk-dt-accent` / `--mk-dt-on-accent` | `var(--mk-accent)` / `var(--mk-on-accent)` | Casillas, contador de filtros, borde y tinte de la fila elegida, marca de búsqueda. |
| `--mk-dt-active-bg` / `--mk-dt-active-color` | `var(--mk-accent-soft)` / `var(--mk-on-accent-soft)` | La frase del filtro activo. |
| `--mk-dt-radius` / `--mk-dt-bg` / `--mk-dt-border` | `20px` / `surface-1` / `outline-soft` | El panel de la tabla. |
| `--mk-dt-row-height` / `--mk-dt-head-height` | `3rem` / `2.75rem` | Alto de filas y encabezado (con `density`, su valor cambia). |
| `--mk-dt-cell-padding-x` | `1rem` | Relleno horizontal de las celdas. |
| `--mk-dt-divider` | `var(--mk-outline-soft)` | Línea entre filas. |
| `--mk-dt-head-bg` / `--mk-dt-head-color` / `--mk-dt-head-size` / `--mk-dt-head-weight` | `surface-2` / `muted` / `0.75rem` / `600` | El encabezado. |
| `--mk-dt-hover-bg` / `--mk-dt-stripe-bg` | texto al 3 % | Fila bajo el puntero y banda de `striped`. |
| `--mk-dt-selected-bg` / `--mk-dt-selected-hover-bg` / `--mk-dt-mark-bg` | acento al 7 % / 11 % / 28 % | Fila elegida (y bajo el puntero) y texto marcado por la búsqueda. |
| `--mk-dt-check-size` / `--mk-dt-check-radius` / `--mk-dt-check-border` | `1.125rem` / `5px` / `var(--mk-outline)` | Las casillas. |
| `--mk-dt-bulk-bg` | `var(--mk-surface-3)` | La barra de las filas elegidas. |
| `--mk-dt-foot-size` / `--mk-dt-foot-color` | `0.8125rem` / `var(--mk-muted)` | El pie (rango y paginador). |
| `--mk-dt-panel-radius` / `--mk-dt-panel-bg` | `20px` / `var(--mk-surface-1)` | Paneles y menús (columnas, filtros, filas, acciones). |
| `--mk-dt-transition` | `0.15s` | Duración de los cambios de color al pasar el puntero. |

## Accesibilidad

Una tabla real con `caption`, encabezados `th scope="col"` con `aria-sort` y botones para ordenar; casillas con etiqueta («Seleccionar Ana Gómez»); el botón de acciones dice de qué fila es y abre un menú de WAI-ARIA; «Filas» es un botón con `aria-haspopup="menu"` y sus opciones son `menuitemradio` con `aria-checked`; la barra de selección es un `toolbar` con nombre. Si la tabla es más ancha que su contenedor, se desplaza de lado dentro de una región enfocable. Un estado discreto anuncia el orden, los resultados, la página y la selección. Con movimiento reducido los cambios son inmediatos.
