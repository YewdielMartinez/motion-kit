# color-field

Campo de texto para colores con una muestra al lado. Acepta todo lo que lee `parseColor`: `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, `rgb()`/`rgba()` y `hsl()`/`hsla()` (con comas o espacios y `/ alfa`).

Mientras escribes, un color válido pinta la muestra (transición de 0,25 s); un texto que aún no es color marca la muestra con un borde discontinuo. Enter o salir del campo lo confirman: un color válido se reescribe en el formato elegido y la muestra rebota (curva pop); uno no válido o vacío sacude el campo, vuelve al último color válido y un estado discreto anuncia «Color no válido». Escape devuelve el último color.

## HTML / Astro

```html
<mk-color-field class="mk-color-field" value="#ff8800"></mk-color-field>
<mk-color-field class="mk-color-field" value="#ff8800" format="rgb" alpha></mk-color-field>

<!-- Con tu propio input y etiqueta: se reutiliza y se devuelve tal cual al destruir. -->
<label class="mk-color-field" data-mk="color-field">Fondo <input name="fondo" value="#123456" /></label>
```

## React

```tsx
<ColorField value={color} onChange={setColor} format="hsl" />
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `value` | `value` | el valor del input, o negro | Color de partida. |
| `format` | `format` | `'hex'` | Cómo se escribe al confirmar: `hex`, `rgb` o `hsl`. |
| `alpha` | `alpha` | `false` | Conserva la transparencia; sin él, los colores se confirman opacos. |
| `label` | `label` | `'Color'` | `aria-label` si el input no tiene etiqueta propia. |
| `name` | `name` | — | Nombre del input en el formulario (envía el texto). |
| `disabled`, `readOnly` | `disabled`, `read-only` | `false` | Estados del input. |
| `onChange(hex, hsva)` | — | — | Al confirmar un color nuevo. |

## API y eventos

`setColor(color, notify = true)`, `value` (hex), `color` (HSVA), `destroy()`. Evento `mk:change` con `{ value, color }`.

## Variables CSS

`--mk-color-checker` (damero bajo los colores translúcidos). El motor escribe `--mk-color-swatch`. Campo de 12 px, muestra de 8 px.

Con movimiento reducido no hay sacudida ni rebote: el texto vuelve igual y el estado lo anuncia.
