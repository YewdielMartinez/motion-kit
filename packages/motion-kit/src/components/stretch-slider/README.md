# stretch-slider

Deslizador elástico sobre un `<input type="range">` nativo: teclado, lectores de pantalla y formularios vienen de la plataforma (el input es invisible pero enfocable y cubre el carril). Dentro del rango, el valor y el relleno siguen al puntero al instante; al pasar un extremo, la pista se estira hacia el puntero con resistencia de goma y vuelve con rebote elástico al soltar.

## Movimiento

- **Reposo, hover, arrastre y foco:** la pista pasa de 8 px a 16 px (`--mk-stretch-height-active`) al pasar el puntero, arrastrar o enfocar con teclado.
- **Más allá de un extremo:** la pista se alarga hasta `maxOverflow` px con decaimiento `tanh`, se adelgaza a ~0,8 y el icono de ese lado se empuja y crece. Al soltar vuelve con la curva elástica (`ELASTIC`, 0,95 s). `maxOverflow="0"` lo desactiva.
- **Valor:** rueda sus cifras (`rollDigits`); mientras arrastras, como mucho cada 90 ms para que se lean.
- **Modo escalonado (`isStepped`):** dibuja una marca por paso intermedio (si caben, hasta 40), se desliza a cada paso con la curva swatch (`.38,.49,0,1.5`) y cada marca rebota un poco.
- **Teclado en un límite:** una tecla contra el mínimo o el máximo da un pequeño tirón elástico.
- Las animaciones se interrumpen: un nuevo gesto corta la anterior.

## HTML / Astro

```html
<mk-stretch-slider class="mk-stretch-slider" label="Volumen" left-icon="volume_mute" right-icon="volume_up" value="40"></mk-stretch-slider>
<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-stretch-slider']);
</script>
```

Vacío, crea su propio input. Un `<input type="range">` escrito dentro se reutiliza (formularios, SSR). Para formatear el valor: `el.formatValue = (n) => n + ' %'`.

## React

```tsx
<StretchSlider label="Volumen" leftIcon="volume_mute" rightIcon="volume_up" defaultValue={40} onChange={setVolume} />
```

Con `value` es controlado; con `defaultValue`, no. Los iconos aceptan un nombre de Material Symbols o cualquier nodo.

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
| --- | --- | --- | --- |
| `min` | `min` | `0` | Valor mínimo. |
| `max` | `max` | `100` | Valor máximo (si no es mayor que `min`, usa `min + 100`). |
| `step` | `step` | `1` | Precisión del valor fuera del modo escalonado. |
| `value` | `value` | el del input, si no el centro | Valor inicial (se ajusta al paso). |
| `isStepped` | `is-stepped` | `false` | Salta de paso en paso con marcas y rebote. |
| `stepSize` | `step-size` | `10` | Tamaño del paso en modo escalonado. |
| `leftIcon` / `rightIcon` | `left-icon` / `right-icon` | sin icono | Ligadura de Material Symbols para cada extremo. Un icono escrito a mano con `data-mk-part="icon"` y `data-mk-side` se respeta. |
| `maxOverflow` | `max-overflow` | `50` | Máximo estiramiento en px más allá de un extremo; `0` lo desactiva. |
| `showValue` | `show-value` | `true` | Muestra el valor con cifras que ruedan. |
| `valuePosition` | `value-position` | `side` | `side` junto a la pista o `top` encima, siguiendo el relleno. |
| `name` | `name` | — | Nombre del campo en el formulario. |
| `label` | `label` | — | Nombre accesible (no pisa `aria-label` ni `aria-labelledby` del input). |
| `disabled` | `disabled` | `false` | Atenúa e ignora puntero y teclado. |
| `formatValue` | propiedad `el.formatValue` | número localizado | Texto del valor y de `aria-valuetext`. |
| `trackColor` | `track-color` | `--mk-surface-4` | Color de la pista. |
| `fillColor` | `fill-color` | `--mk-accent` | Color del relleno. |
| `iconColor` | `icon-color` | `--mk-muted` | Color de los iconos. |
| `height` | `height` | `8px` | Grosor en reposo (número = px). |
| `activeHeight` | `active-height` | `16px` | Grosor en hover, arrastre y foco. |
| `onChange(value)` | — | — | Cada cambio del valor (arrastre, teclas, `setValue`). |
| `onCommit(value)` | — | — | El valor se asienta: al soltar, con tecla o con `setValue`. |

En React, `instanceRef` expone la instancia. Los atributos del custom element reconstruyen el motor conservando el valor editado (salvo que cambie `value`).

## Eventos

- `mk:input` (`{ value }`): en cada cambio del valor.
- `mk:change` (`{ value, previous }`): cuando el valor se confirma y ha cambiado.
- Además, el input nativo emite sus propios `input` y `change`.

## Métodos

- `setValue(value, notify = true)`: se desliza al valor ajustado al paso; con `notify = false` no emite eventos ni callbacks. Ignora valores no finitos.
- `value`: valor actual.
- `destroy()`: restaura el input, quita las partes creadas, las variables CSS y el estilo original.

El reset de un formulario devuelve el valor inicial sin eventos.

## Variables CSS

Configurables: `--mk-stretch-height` (8px), `--mk-stretch-height-active` (16px), `--mk-stretch-track` (`--mk-surface-4`), `--mk-stretch-fill` (`--mk-accent`), `--mk-stretch-icon` (`--mk-muted`), `--mk-stretch-icon-active` (`--mk-text`), `--mk-stretch-icon-size` (22px), `--mk-stretch-hit` (2.75rem, zona táctil).

Las escribe el motor y puedes leerlas: `--mk-stretch-ratio`, `--mk-stretch-left`, `--mk-stretch-right`, `--mk-stretch-sy`, `--mk-stretch-left-s`, `--mk-stretch-right-s`, `--mk-stretch-right-amount`.

## Accesibilidad

- Es un `input[type=range]` nativo: rol `slider`, flechas, Re Pág, Av Pág, Inicio y Fin, y `aria-valuetext` cuando hay `formatValue`.
- El anillo de foco solo aparece con teclado; un clic no lo muestra.
- El valor dibujado, la pista y los iconos son `aria-hidden`: el input anuncia el valor.
- Marcas en el elemento: `data-mk-dragging`, `data-mk-at-min`, `data-mk-at-max`, `data-mk-edge`.
- Movimiento reducido: el valor, el relleno y las teclas funcionan igual, sin deslizamientos, estiramiento elástico ni rebotes.
