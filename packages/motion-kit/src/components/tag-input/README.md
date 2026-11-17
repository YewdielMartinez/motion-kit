# tag-input

Entrada de etiquetas libres con autocompletado. Enter o una coma añaden lo escrito (o la sugerencia resaltada); al pegar «a, b; c» se añade cada una, una tras otra. Los chips nuevos aparecen con un pop y los que se quitan se pliegan. Las sugerencias salen del campo con una píldora que se desliza por la activa y las letras escritas marcadas.

Una etiqueta repetida hace sonar el chip que ya la tiene (sacudida y anillo). Si `validate`, `restrict` o `max` rechazan una, el campo se sacude y debajo dice por qué (`aria-invalid` y el mensaje ligado al campo). Retroceso con el campo vacío marca el último chip y luego lo quita; ← llega a los chips.

## HTML / Astro

```html
<mk-tag-input class="mk-tag-input" label="Etiquetas" value="diseño,urgente"
  suggestions="diseño,código,contenido,urgente,cliente" max="6" name="etiquetas"></mk-tag-input>
```

## React

```tsx
<TagInput value={tags} onChange={setTags} suggestions={known}
  validate={(tag) => (tag.length > 24 ? 'Máximo 24 letras' : null)} />
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `value` | `value` (lista con comas) | — | Etiquetas iniciales. |
| `suggestions` | `suggestions` (lista) | — | Se ofrecen al escribir. |
| `placeholder` | `placeholder` | `'Añadir etiqueta…'` | Texto del campo vacío. |
| `label` | `label` | el `<label>` escrito, o «Etiquetas» | Nombre accesible. |
| `name` | `name` | — | Campos ocultos `name[]`. |
| `max` | `max` | sin límite | Máximo de etiquetas. |
| `restrict` | `restrict` | `false` | Solo etiquetas de las sugerencias. |
| `allowDuplicates` | `allow-duplicates` | `false` | Permitir repetidas (sin distinguir mayúsculas ni tildes). |
| `validate(tag, tags)` | — | — | Devuelve un mensaje para rechazarla. |
| `transform(tag)` | — | quitar espacios sobrantes | Limpia la etiqueta antes de añadirla. |
| `disabled` | `disabled` | `false` | Desactivado. |
| `size` | `size` | `'md'` | `'sm'`, `'md'` o `'lg'`: alto y letra del campo (36, 44, 52 px). Cambia en su sitio. |
| `variant` | `variant` | `'filled'` | `'filled'` o `'outlined'` (un filo, sin relleno). Cambia en su sitio. |
| `labels` | `labels` (JSON) | español | Textos fijos para otro idioma (claves abajo, en Personalización). Cambia en su sitio. |
| `onChange(tags)` | — | — | Cada cambio. |

## API y eventos

`setValue(tags, notify = false)`, `add(tag)` (devuelve `false` si se rechaza), `remove(tag)`, `setSuggestions(list)`, `setSize(size)`, `setVariant(variant)`, `setLabels(labels)`, `value`, `destroy()`. Evento `mk:change` con `{ value }`.

Con movimiento reducido los chips aparecen y desaparecen sin animación.

## Personalización

Pon las variables en el propio componente, en un ancestro o en `:root`; todas caen al valor de hoy, así que sin ellas nada cambia y los 19 temas siguen funcionando. Los chips y la lista de sugerencias se comparten con `multi-select`: `--mk-chip-*` y `--mk-listbox-*` (tabla en su README: altura, radio, relleno, colores, letra, píldora activa, casilla y sombra).

| Variable | Por defecto | Qué cambia |
|---|---|---|
| `--mk-tag-input-min-height` | `2.75rem` (`2.25rem` en `sm`, `3.25rem` en `lg`) | Alto mínimo del campo. |
| `--mk-tag-input-radius` | `12px` | Radio del campo. |
| `--mk-tag-input-padding` | `0.35rem 0.5rem` | Relleno del campo. |
| `--mk-tag-input-gap` | `0.35rem` | Espacio entre chips y entrada. |
| `--mk-tag-input-bg` | `--mk-surface-3` | Relleno del campo. |
| `--mk-tag-input-color` | `--mk-text` | Color del texto. |
| `--mk-tag-input-font-size` | `inherit` (`0.8125rem` / `1rem`) | Tamaño de letra del campo. |
| `--mk-tag-input-ring` | acento al 35 % | Anillo de foco. |
| `--mk-tag-input-border` | `--mk-outline` | Filo de la variante `outlined`. |
| `--mk-tag-input-placeholder` | `--mk-muted` | Color del placeholder. |
| `--mk-tag-input-error` | `--mk-error` | Mensaje de rechazo y anillo del campo inválido. |

```css
.invite { --mk-tag-input-radius: 20px; --mk-chip-radius: 999px; --mk-tag-input-error: #d9480f; }
```

Opciones de estructura: `size` (`sm` · `md` · `lg`), `variant` (`filled` · `outlined`) y `labels`; las tres cambian en su sitio. Claves de `labels` (`{tag}`, `{max}` y `{label}` se sustituyen): `remove` (`'Quitar {label}'`), `placeholder` (`'Añadir etiqueta…'`), `name` (`'Etiquetas'`), `suggestions` (`'Sugerencias'`), `noSuggestions` (`'Sin sugerencias'`), `duplicate` (`'Ya existe «{tag}»'`), `limit` (`'Máximo {max} etiquetas'`), `notAllowed` (`'«{tag}» no está en la lista'`), `added` (`'{tag} añadida'`) y `removed` (`'{tag} quitada'`).
