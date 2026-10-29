# color-picker

Selector de color completo: un botón con la muestra y el código que, al pulsarlo, crece hasta un panel (el mismo `dialog` anclado de motion-kit, que sale del botón y se pliega de vuelta en él; como las opciones de `menu`, sus secciones entran en cascada mientras la superficie crece). El panel tiene un área de saturación y brillo (`color-area`), un deslizador de tono, uno de opacidad (con `alpha`), un campo de código (`color-field`), colores guardados y un cuentagotas donde el navegador ofrece `EyeDropper`. Con `inline` el panel se muestra en su sitio, sin botón.

Hay un solo color: cambie el control que cambie, los demás se deslizan al nuevo valor (curva swing), la muestra del botón cambia en directo y su código rueda al confirmar. Los colores guardados rebotan al pulsarlos y se marcan con `aria-pressed`.

Importa también `css/components/dialog.css` (el panel es un diálogo anclado), `color-area.css`, `color-slider.css` y `color-field.css`, o el CSS completo. La CLI los copia: la entrada `requires` dialog, color-area, color-slider y color-field.

## HTML / Astro

```html
<mk-color-picker class="mk-color-picker" value="#3b82f6" label="Color del evento"></mk-color-picker>
<mk-color-picker class="mk-color-picker" inline alpha swatches="#111111,#ef4444,#22c55e"></mk-color-picker>
```

## React

```tsx
const [color, setColor] = useState('#22c55e');
<ColorPicker value={color} onInput={setColor} label="Color de la etiqueta" />
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `value` | `value` | `'#ff8800'` | Color de partida. |
| `alpha` | `alpha` | `false` | Añade el deslizador de opacidad y conserva la transparencia. |
| `format` | `format` | `'hex'` | Formato del campo de código: `hex`, `rgb` o `hsl`. |
| `swatches` | `swatches` (lista con comas) | 8 colores | Colores guardados; `[]` los quita. |
| `label` | `label` | `'Color'` | Nombre accesible; el botón dice «<label>: #rrggbb». |
| `name` | `name` | — | Un input oculto envía el hex. |
| `disabled` | `disabled` | `false` | Desactiva botón y controles. |
| `inline` | `inline` | `false` | Panel en su sitio, sin botón ni popover. |
| `eyedropper` | `eyedropper` | `true` | Botón de cuentagotas donde exista la API. |
| `onInput(hex, hsva)` | — | — | En directo, al arrastrar. |
| `onChange(hex, hsva)` | — | — | Color confirmado. |

## API y eventos

`open()`, `close()`, `setColor(color, notify = true)`, `value`, `color`, `isOpen`, `destroy()`. Eventos `mk:input` y `mk:change` con `{ value, color }`; los de las piezas internas se detienen en el panel, así que quien escucha al selector solo oye al selector.

## Accesibilidad

El botón tiene `aria-haspopup="dialog"` y `aria-expanded`. Escape o un clic fuera cierran el panel y el foco vuelve al botón. El cuentagotas, si se cancela, no cambia nada. Con movimiento reducido el panel aparece sin crecer y los controles saltan a su valor.
