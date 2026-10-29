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
| `onChange(tags)` | — | — | Cada cambio. |

## API y eventos

`setValue(tags, notify = false)`, `add(tag)` (devuelve `false` si se rechaza), `remove(tag)`, `setSuggestions(list)`, `value`, `destroy()`. Evento `mk:change` con `{ value }`.

Con movimiento reducido los chips aparecen y desaparecen sin animación.
