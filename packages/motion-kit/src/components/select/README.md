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
| `onChange(value)` | evento `change` del `<select>` / `mk:change` | — | Avisa al elegir. |

Instancia: `setValue(value, notify?)`, `setOptions(options)`, `refresh()`, `open()`, `close()`, `value`, `destroy()`.

## Accesibilidad

El botón tiene `aria-haspopup="menu"` y `aria-expanded`; el menú usa `menuitemradio` con `aria-checked` en la opción elegida. ↓ ↑ Intro y Espacio abren el menú; con el botón cerrado, escribir una letra elige la siguiente opción que empieza por ella. Funciona dentro de diálogos, paneles y popovers sin cerrarlos. Con movimiento reducido el menú aparece sin escalonado y el valor cambia sin blur.
