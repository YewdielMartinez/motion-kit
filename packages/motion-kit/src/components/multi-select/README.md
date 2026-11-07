# multi-select

Selección múltiple con chips y búsqueda: un campo combobox que guarda lo elegido como chips y deja escribir para filtrar. Al escribir, la lista se filtra (letras en orden, sin importar tildes ni mayúsculas) y marca las letras que coinciden. La lista sale del campo (desde 96 % y un blur de 6 px, .22 s, curva pop) y la opción activa es una píldora que se desliza (.3 s, curva swing). Enter o un clic marcan o desmarcan una opción, y su casilla se dibuja sola.

Los chips aparecen con un pop y se pliegan al quitarlos mientras los demás se recolocan. Retroceso con la búsqueda vacía marca el último chip (un anillo) y la segunda vez lo quita; ← llega a los chips y Supr quita el enfocado. Con `max`, al llegar al límite el campo se sacude y las demás opciones se desactivan.

## HTML / Astro

```html
<!-- Con un <select multiple> escrito: da las opciones y se mantiene sincronizado, así el formulario envía como siempre. -->
<mk-multi-select class="mk-multi-select" label="Equipo">
  <select multiple name="equipo">
    <optgroup label="Diseño"><option value="ana">Ana Gómez</option><option value="luis" selected>Luis Peña</option></optgroup>
    <optgroup label="Código"><option value="sofia">Sofía Ruiz</option></optgroup>
  </select>
</mk-multi-select>

<!-- O con opciones en JSON (y name para los campos ocultos name[]): -->
<mk-multi-select options='[{"value":"mx","label":"México"},{"value":"es","label":"España"}]' value="mx" name="paises" max="3"></mk-multi-select>
```

## React

```tsx
<MultiSelect options={people} value={chosen} onChange={setChosen} label="Responsables" max={3} />
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `options` | `options` (JSON) | el `<select multiple>` | `{ value, label, group?, hint?, disabled? }[]`. |
| `value` | `value` (lista con comas) | lo seleccionado | Valores elegidos. |
| `placeholder` | `placeholder` | `'Buscar…'` | Texto de la búsqueda vacía. |
| `label` | `label` | el `<label>` escrito | Nombre accesible. |
| `name` | `name` | — | Campos ocultos `name[]` (sin `<select>` escrito). |
| `max` | `max` | sin límite | Máximo de opciones. |
| `closeOnSelect` | `close-on-select` | `false` | Cerrar la lista tras cada elección. |
| `disabled` | `disabled` | `false` | Desactivado. |
| `labels` | `labels` (JSON) | textos en español | Textos para otro idioma (ver abajo). |
| `onChange(values)` | — | — | Cada cambio. |

### Textos (`labels`)

Todo lo que el campo escribe o anuncia se puede cambiar. `{label}`, `{count}` y `{max}` se sustituyen.

| Clave | Por defecto | Dónde |
|---|---|---|
| `clearAll` | `'Quitar todo'` | aria-label del botón que vacía el campo |
| `remove` | `'Quitar {label}'` | aria-label de la × de cada chip |
| `cleared` | `'Selección vacía'` | anuncio al vaciar |
| `noResults` | `'Sin coincidencias'` | lista sin resultados |
| `limit` | `'Máximo {max} opciones'` | anuncio al llegar a `max` |
| `added` | `'{label} añadida. {count} seleccionadas.'` | anuncio al añadir |
| `removed` | `'{label} quitada. {count} seleccionadas.'` | anuncio al quitar |

```tsx
<MultiSelect options={people} labels={{ clearAll: 'Clear all', remove: 'Remove {label}', cleared: 'Selection cleared', noResults: 'No matches', added: '{label} added, {count} selected', removed: '{label} removed, {count} selected', limit: 'Up to {max}' }} placeholder="Search…" label="People" />
```

## API y eventos

`setValue(values, notify = false)`, `setOptions(options)`, `open()`, `close()`, `value`, `destroy()`. Evento `mk:change` con `{ value }`.

## Accesibilidad

Combobox con `aria-expanded`, `aria-controls` y `aria-activedescendant`; lista `role="listbox"` con `aria-multiselectable`; los botones de los chips dicen «Quitar <nombre>» y un estado discreto anuncia cada cambio. La lista vive en la capa superior, así que ningún `overflow` la recorta. Con movimiento reducido todo cambia sin animación.
