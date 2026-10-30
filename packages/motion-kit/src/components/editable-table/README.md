# editable-table

Tabla editable con edición de celdas, validación y guardado, montada sobre `data-table`: conserva su orden, búsqueda, filtros, páginas y selección. Un anillo de acento se desliza de celda en celda con las flechas (.22 s, curva swing). Intro, F2 o simplemente empezar a escribir abren el editor de la celda (texto, número, fecha, opción o casilla) con un pequeño pop. Intro guarda y baja, Tab avanza de lado y Escape deja la celda como estaba.

Un valor que no pasa la validación sacude el editor y una línea explica por qué. Las celdas cambiadas llevan un punto de acento que hace pop y un tinte suave, y sobre la tabla se despliega una barra con el número de cambios (que rueda), «Descartar» y «Guardar» (también Ctrl/⌘ + S). Guardar espera a `onSave()`: el botón gira y luego las celdas guardadas destellan y sus marcas se apagan; si falla, la barra se sacude y los cambios se quedan. Las filas nuevas entran arriba con su primera celda abierta.

## HTML / Astro

```html
<mk-editable-table class="mk-editable-table" new-row='{"categoria":"hogar","activo":true}'
  columns='[{"key":"producto","label":"Producto","required":true},
            {"key":"precio","label":"Precio","type":"number","min":0},
            {"key":"categoria","label":"Categoría","type":"select","options":[{"value":"hogar","label":"Hogar"},{"value":"cocina","label":"Cocina"}]},
            {"key":"activo","label":"Activo","type":"boolean"}]'
  rows='[{"id":1,"producto":"Taza","precio":189,"categoria":"cocina","activo":true}]'></mk-editable-table>

<script>
  const table = document.querySelector('mk-editable-table');
  table.addEventListener('mk:save', (event) => enviar(event.detail.changes));
</script>
```

Con JavaScript, `createEditableTable(root, opciones)` recibe `onSave` (una promesa: si se rechaza, los cambios se quedan) y `validate` en cada columna.

## React

```tsx
<EditableTable
  columns={columnas}
  rows={productos}
  newRow={() => ({ categoria: 'hogar', activo: true })}
  onSave={async (cambios, filas) => {
    await api.guardar(cambios);
    setProductos(filas);
  }}
/>
```

Unas `rows` nuevas desde la app reemplazan las de la tabla (los cambios pendientes se van con ellas): devuélvelas después de guardar.

## Columnas

Las de `data-table` y además: `editable` (por defecto `true`; una columna con `render` no se edita), `editor` (`text`, `number`, `date`, `select` o `checkbox`; por defecto según `type`), `required`, `min`, `max` y `validate(valor, fila)`, que devuelve un mensaje o nada. Los números aceptan coma o punto decimal.

## Opciones

Todas las de `data-table`, más:

| Opción | Atributo | Qué hace |
|---|---|---|
| `onSave(cambios, filas)` | — (evento `mk:save`) | Guarda los cambios; si la promesa se rechaza, se quedan pendientes. |
| `onChange(cambios)` | — (evento `mk:change`) | Después de cada edición. |
| `newRow()` | `new-row` (JSON) | Valores de una fila nueva; muestra «Agregar fila». |

Cada cambio es `{ id, row, changes, isNew?, removed? }`.

## API

`edit(id, clave)`, `setValue(id, clave, valor)` (devuelve `false` si no pasa la validación), `addRow(valores?)`, `removeRows(ids)`, `save()`, `discard()`, `setRows(filas)`, `changes`, `dirty`, `rows`, `table` (la `data-table` de abajo), `destroy()`.

## Teclado

Flechas para moverse; Inicio y Fin van al principio o al final de la fila (con Ctrl, de la tabla); Intro o F2 editan; escribir empieza a editar con lo escrito; Supr o Retroceso vacían la celda; Espacio cambia una casilla. Dentro del editor, Intro guarda y baja, Tab y Mayús + Tab guardan y avanzan, y Escape cancela. Ctrl/⌘ + S guarda todo.

## Accesibilidad

La tabla es un `grid` de WAI-ARIA con una sola celda tabulable (tabindex móvil), `aria-readonly` en las celdas que no se editan y un editor con nombre («Precio, editar») que marca `aria-invalid` cuando el valor no pasa. Los errores se anuncian como alerta y un estado discreto anuncia lo guardado y lo descartado. Con movimiento reducido no hay deslizamientos ni destellos.
