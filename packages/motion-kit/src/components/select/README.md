# select

Una elección de una lista que se abre como el `menu` del kit (crece desde su botón y las opciones entran escalonadas) en lugar de la lista del sistema. Mejora un `<select>` escrito a mano, o crea uno desde `options`, y lo mantiene sincronizado y oculto: los formularios lo envían y sus escuchas de `change` siguen funcionando. El valor elegido entra con un blur breve y el chevron gira. Una lista larga se desplaza con la barra de [`scroll-area`](../scroll-area/README.md), no con la del sistema; respeta las esquinas redondeadas del menú y funde los bordes.

## HTML / Astro

```html
<mk-select class="mk-select" label="Responsable">
  <select name="owner">
    <option value="">Elige a alguien</option>
    <optgroup label="Diseño"><option value="ana">Ana Gómez</option></optgroup>
    <optgroup label="Código"><option value="leo">Leo Ruiz</option></optgroup>
  </select>
</mk-select>
<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-select']);
</script>
```

Dentro de un `.mk-field` el botón toma la altura, el radio y el relleno de los demás campos. Para cambiar el valor desde fuera usa el atributo `value` (o `setValue` en la instancia); el `<select>` y el botón se actualizan juntos.

## React

```tsx
<Select label="Prioridad" name="priority" value={priority} onChange={setPriority}
  options={[{ value: 'low', label: 'Baja' }, { value: 'normal', label: 'Normal' }, { value: 'high', label: 'Alta' }]} />
```

`options` acepta `{ value, label, disabled?, group? }`; `group` crea encabezados como `<optgroup>`.

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `options` | — | las del `<select>` | Opciones; sin ellas se leen del `<select>` interior. |
| `value` | `value` | el del `<select>` | Valor elegido. |
| `name` | `name` | — | Nombre del `<select>` que crea (uno escrito conserva el suyo). |
| `label` | `label` | `'Opciones'` | Nombre accesible; el botón se lee «label: elegido». |
| `placeholder` | `placeholder` | texto de la opción vacía o `'Elige…'` | Texto mientras no hay elección. |
| `disabled` | `disabled` | `false` | Desactiva el botón. |
| `size` | `size` | `'md'` | `'sm'`, `'md'` o `'lg'`: alto y letra del botón. Cambia en su sitio. |
| `variant` | `variant` | `'filled'` | `'filled'` (relleno tonal) o `'outlined'` (un filo, sin relleno). Cambia en su sitio. |
| `labels` | `labels` (JSON) | español | Textos fijos: `menu` (nombre del menú, `'Opciones'`), `placeholder` (`'Elige…'`) y `trigger` (`'{label}: {value}'`). Cambia en su sitio. |
| `onChange(value)` | evento `change` del `<select>` / `mk:change` | — | Avisa al elegir. |

Instancia: `setValue(value, notify?)`, `setOptions(options)` (el valor elegido se conserva si sigue ofrecido), `setSize(size)`, `setVariant(variant)`, `setLabels(labels)`, `refresh()`, `open()`, `close()`, `value`, `destroy()`.

## Accesibilidad

El botón tiene `aria-haspopup="menu"` y `aria-expanded`; el menú usa `menuitemradio` con `aria-checked` en la opción elegida. ↓ ↑ Intro y Espacio abren el menú; con el botón cerrado, escribir una letra elige la siguiente opción que empieza por ella. Funciona dentro de diálogos, paneles y popovers sin cerrarlos. Con movimiento reducido el menú aparece sin escalonado y el valor cambia sin blur.

## Personalización

Pon las variables en el propio componente, en un ancestro o en `:root`; todas caen al valor de hoy, así que sin ellas nada cambia y los 19 temas siguen funcionando.

| Variable | Por defecto | Qué cambia |
|---|---|---|
| `--mk-select-height` | `2.5rem` (`2rem` en `sm`, `3rem` en `lg`) | Alto del botón. |
| `--mk-select-radius` | `12px` | Radio del botón. |
| `--mk-select-padding` | `0 0.55rem 0 0.8rem` | Relleno interior del botón. |
| `--mk-select-gap` | `0.5rem` | Espacio entre el texto y el chevron. |
| `--mk-select-bg` | `--mk-surface-3` | Relleno del botón. |
| `--mk-select-bg-hover` | el relleno mezclado con el texto | Relleno bajo el puntero y con el menú abierto. |
| `--mk-select-color` | `--mk-text` | Color del texto elegido. |
| `--mk-select-font-size` | `0.875rem` (`0.8125rem` / `1rem`) | Tamaño de letra del botón. |
| `--mk-select-placeholder` | `--mk-muted` | Color del texto mientras no hay elección. |
| `--mk-select-chevron` | `--mk-muted` | Color del chevron. |
| `--mk-select-ring` | acento al 35 % | Anillo de foco. |
| `--mk-select-border` | `--mk-outline` | Filo de la variante `outlined`. |
| `--mk-select-duration` | `0.15s` | Duración del cambio de relleno. |
| `--mk-select-menu-bg` | `--mk-surface-1` | Fondo del menú. |
| `--mk-select-menu-radius` | `16px` | Radio del menú. |
| `--mk-select-menu-shadow` | filo + sombra suave | Sombra del menú. |
| `--mk-select-menu-min-width` / `--mk-select-menu-max-height` | `10rem` / `min(20rem, 60dvh)` | Ancho mínimo y alto máximo (después, la lista se desplaza). |
| `--mk-select-menu-padding` | `0.375rem` | Relleno de la lista de opciones. |
| `--mk-select-item-height` | `2.25rem` | Alto mínimo de cada opción. |
| `--mk-select-item-radius` | `8px` | Radio de cada opción. |
| `--mk-select-item-hover` | `--mk-surface-2` | Fondo de la opción bajo el puntero o el foco. |
| `--mk-select-item-font-size` / `--mk-select-item-selected-weight` | `0.875rem` / `600` | Letra de las opciones y peso de la elegida. |
| `--mk-select-check` | el color del texto | Color de la marca de la opción elegida. |
| `--mk-select-group-color` | `--mk-muted` | Color de los encabezados de grupo. |

```css
.team-picker { --mk-select-radius: 999px; --mk-select-bg: #f1ecff; --mk-select-menu-radius: 24px; }
```

Opciones de estructura: `size` (`sm` · `md` · `lg`: 32, 40 y 48 px) y `variant` (`filled` o `outlined`, sin relleno y con un filo). Ambas, y `labels`, cambian en su sitio, sin rehacer el botón ni perder el valor.

```tsx
<Select size="sm" variant="outlined" label="Team" options={teams}
  labels={{ menu: 'Options', placeholder: 'Choose…', trigger: '{label}: {value}' }} />
```
