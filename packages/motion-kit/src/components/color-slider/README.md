# color-slider

Deslizador de un canal de color (tono, saturación, brillo, luminosidad, rojo, verde, azul u opacidad) sobre un `<input type="range">` nativo: teclado, táctil y formularios vienen de la plataforma. El motor pinta la pista con el degradado de ese canal para el color actual (la opacidad sobre un damero) y un pulgar redondo relleno del color.

Origen: línea Melon Mind. El pulgar se desliza 0,35 s con la curva swing (`.38,.49,0,1.5`) al usar el teclado o `setColor`, y sigue al puntero en 0,1 s al arrastrar. Al agarrarlo crece (curva click `.37,1.42,.37,1`) y aparece encima una lupa con el color (curva pop); al soltar, la lupa se desvanece con blur. El valor mostrado rueda.

## HTML / Astro

```html
<mk-color-slider class="mk-color-slider" channel="hue" value="#ff8800" show-value></mk-color-slider>
<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-color-slider']);
</script>
```

## React

```tsx
const [color, setColor] = useState('#ff8800');
<ColorSlider channel="hue" value={color} onInput={setColor} showValue />
```

Con `value` es controlado; con `defaultValue` guarda su propio color.

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `channel` | `channel` | `'hue'` | Canal: `hue`, `saturation`, `brightness`, `lightness`, `red`, `green`, `blue`, `alpha`. |
| `value` | `value` | `'hsl(0 100% 50%)'` | Color de partida: hex, `rgb()`, `hsl()` o un objeto HSVA. |
| `label` | `label` | nombre del canal | Nombre accesible (Tono, Saturación, Brillo, Luminosidad, Rojo, Verde, Azul, Opacidad). |
| `orientation` | `orientation` | `'horizontal'` | `vertical` pone la pista de pie (abajo es el mínimo). |
| `step` | `step` | `1` (opacidad `0.01`) | Paso del input. |
| `showValue` | `show-value` | `false` | Muestra el valor («210°», «64 %», «136») en un `<output>`. |
| `name` | `name` | — | Un input oculto envía el hex con el formulario. |
| `disabled` | `disabled` | `false` | Desactiva el input. |
| `onInput(hex, hsva)` | — | — | Cada movimiento. |
| `onChange(hex, hsva)` | — | — | Valor confirmado (al soltar o con una tecla). |

## API

`setColor(color, notify = true)` cambia el color (otro control lo movió; con `notify=false` no llama a los callbacks), `value` (hex, `#rrggbbaa` si es translúcido), `color` (copia HSVA), `destroy()`.

## Eventos

`mk:input` y `mk:change` con `{ value, color }`.

## Variables CSS

`--mk-color-size` (1.75rem, alto de la pista y del pulgar), `--mk-color-length` (12rem, alto en vertical), `--mk-color-checker` (damero bajo los colores translúcidos). El motor escribe `--mk-color-track`, `--mk-color-thumb` y `--mk-color-pos`.

## Accesibilidad

Es un input range nativo con `aria-valuetext` legible («210°», «64 %») y `aria-orientation`. Con movimiento reducido no hay escalas ni deslizamientos: el pulgar salta a su sitio y la lupa aparece sin animar mientras se arrastra. Deja unos 3,5 rem libres encima para que la lupa no se corte.
