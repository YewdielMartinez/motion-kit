# color-area

Área de saturación (horizontal) × brillo (vertical) en el tono actual. Al pulsar, el pulgar salta a ese punto (deslizamiento swing de 0,35 s) y luego sigue al puntero de cerca (0,1 s); al soltar se confirma el color. Al agarrarlo crece con la curva click y aparece encima una lupa con el color, como en `color-slider`; cerca del borde superior la lupa pasa debajo del pulgar (`data-mk-loupe-below`), para que un panel que recorta su contenido (el popover de `color-picker`) no la corte.

Dos inputs range ocultos a la vista («Saturación» y «Brillo», `aria-roledescription="selector de color 2D"`) llevan el valor para el teclado y los lectores de pantalla, con un `aria-valuetext` que dice los dos («Saturación 64 %, brillo 80 %»).

## HTML / Astro

```html
<mk-color-area class="mk-color-area" value="#ff8800"></mk-color-area>
<mk-color-slider class="mk-color-slider" channel="hue" value="#ff8800"></mk-color-slider>
```

## React

```tsx
const [color, setColor] = useState('#ff8800');
<ColorArea value={color} onInput={setColor} />
<ColorSlider channel="hue" value={color} onInput={setColor} />
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `value` | `value` | `'hsl(0 100% 50%)'` | Color: hex, `rgb()`, `hsl()` o HSVA. El tono pinta el área. |
| `label` | `label` | `'Color'` | Nombre accesible del grupo. |
| `step` | `step` | `1` | Paso de saturación y brillo. |
| `name` | `name` | — | Un input oculto envía el hex. |
| `disabled` | `disabled` | `false` | Sin arrastre ni teclado. |
| `onInput(hex, hsva)` | — | — | Cada movimiento. |
| `onChange(hex, hsva)` | — | — | Al soltar y con cada tecla. |

## Teclado

| Tecla | Acción |
|---|---|
| ← / → | Saturación −/+ paso |
| ↑ / ↓ | Brillo +/− paso |
| Mayús + flecha | Paso × 10 |
| RePág / AvPág | Brillo ± 10 |
| Inicio / Fin | Saturación mínima / máxima |

## API y eventos

`setColor(color, notify = true)`, `value` (hex), `color` (HSVA), `destroy()`. Eventos `mk:input` y `mk:change` con `{ value, color }`.

## Variables CSS

`--mk-color-area-height` (11rem), `--mk-color-checker`. El motor escribe `--mk-color-area`, `--mk-color-thumb`, `--mk-color-x` y `--mk-color-y`. Las esquinas son de 12 px; deja aire alrededor para que el pulgar y la lupa no se corten. Con movimiento reducido no hay escalas ni deslizamientos y la lupa aparece sin animar mientras se arrastra.
