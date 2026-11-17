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
| `size` | `size` | `'md'` | `'sm'`, `'md'` o `'lg'`: alto y letra del campo (36, 44, 52 px). Cambia en su sitio. |
| `variant` | `variant` | `'filled'` | `'filled'` o `'outlined'` (un filo, sin relleno). Cambia en su sitio. |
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
| `search` | `'Buscar…'` | placeholder de la búsqueda (si no hay `placeholder`) |
| `name` | `'Selección'` | nombre accesible (si no hay `label` ni <label>) |

```tsx
<MultiSelect options={people} labels={{ clearAll: 'Clear all', remove: 'Remove {label}', cleared: 'Selection cleared', noResults: 'No matches', added: '{label} added, {count} selected', removed: '{label} removed, {count} selected', limit: 'Up to {max}' }} placeholder="Search…" label="People" />
```

## API y eventos

`setValue(values, notify = false)`, `setOptions(options)`, `setSize(size)`, `setVariant(variant)`, `setLabels(labels)`, `open()`, `close()`, `value`, `destroy()`. Evento `mk:change` con `{ value }`.

## Accesibilidad

Combobox con `aria-expanded`, `aria-controls` y `aria-activedescendant`; lista `role="listbox"` con `aria-multiselectable`; los botones de los chips dicen «Quitar <nombre>» y un estado discreto anuncia cada cambio. La lista vive en la capa superior, así que ningún `overflow` la recorta. Con movimiento reducido todo cambia sin animación.

## Personalización

Pon las variables en el propio componente, en un ancestro o en `:root`; todas caen al valor de hoy, así que sin ellas nada cambia y los 19 temas siguen funcionando. Los chips y la lista se comparten con `tag-input`: sus variables llevan el prefijo `--mk-chip-*` y `--mk-listbox-*`.

| Variable | Por defecto | Qué cambia |
|---|---|---|
| `--mk-multi-select-min-height` | `2.75rem` (`2.25rem` en `sm`, `3.25rem` en `lg`) | Alto mínimo del campo. |
| `--mk-multi-select-radius` | `12px` | Radio del campo. |
| `--mk-multi-select-padding` | `0.35rem 0.4rem 0.35rem 0.5rem` | Relleno del campo. |
| `--mk-multi-select-gap` | `0.35rem` | Espacio entre chips y búsqueda. |
| `--mk-multi-select-bg` | `--mk-surface-3` | Relleno del campo. |
| `--mk-multi-select-color` | `--mk-text` | Color del texto. |
| `--mk-multi-select-font-size` | `inherit` (`0.8125rem` / `1rem`) | Tamaño de letra del campo. |
| `--mk-multi-select-ring` | acento al 35 % | Anillo de foco. |
| `--mk-multi-select-border` | `--mk-outline` | Filo de la variante `outlined`. |
| `--mk-multi-select-placeholder` | `--mk-muted` | Color del placeholder. |
| `--mk-multi-select-icon` / `-icon-hover` | `--mk-muted` / `--mk-text` | Botón de vaciar y chevron. |
| `--mk-chip-height` / `-radius` / `-padding` / `-gap` | `1.75rem` / `8px` / `0 0.2rem 0 0.6rem` / `0.15rem` | Forma de cada chip. |
| `--mk-chip-bg` / `-color` / `-ring` | `--mk-accent-soft` / `--mk-on-accent-soft` / `--mk-accent` | Colores del chip y su anillo (foco o armado). |
| `--mk-chip-font-size` / `-font-weight` | `0.8125rem` / `500` | Letra del chip. |
| `--mk-listbox-bg` / `-color` / `-border` | `--mk-surface-1` / `--mk-text` / `--mk-outline-soft` | Superficie, texto y filo de la lista. |
| `--mk-listbox-radius` / `-padding` / `-max-height` | `16px` / `0.35rem` / `min(18rem, 50vh)` | Forma y alto de la lista. |
| `--mk-listbox-shadow` | sombra suave | Sombra de la lista. |
| `--mk-listbox-font-size` | `0.9375rem` | Letra de la lista. |
| `--mk-listbox-pill` / `-pill-radius` | `--mk-accent-soft` / `10px` | Píldora de la opción activa. |
| `--mk-listbox-option-height` / `-option-radius` | `2.5rem` / `10px` | Cada opción. |
| `--mk-listbox-check` / `-check-color` | `--mk-accent` / `--mk-on-accent` | Casilla de la opción elegida. |
| `--mk-listbox-mark` / `-muted` | `--mk-accent` / `--mk-muted` | Subrayado de lo escrito; pistas, grupos y vacío. |

```css
.people { --mk-multi-select-radius: 999px; --mk-chip-radius: 999px; --mk-chip-bg: #e5dcff; --mk-chip-color: #2d1b69; }
```

Opciones de estructura: `size` (`sm` · `md` · `lg`) y `variant` (`filled` · `outlined`); las dos y `labels` cambian en su sitio, sin rehacer el campo ni perder lo elegido. `labels` admite además `search` (placeholder, `'Buscar…'`) y `name` (nombre accesible, `'Selección'`).
