# fuse-button

Botones en píldora que se funden en uno como un líquido y vuelven a separarse. Dos botones `<button>` reales flotan sobre una capa de blobs con el filtro gooey del kit (`blob-nav/goo.ts`): solo los blobs se funden, las etiquetas siguen nítidas. Dos modos:

- **`fuse`** (por defecto): `[Cancelar] [Confirmar]`. Al confirmar se funden en una sola píldora con spinner, y después «Hecho» (marca dibujada y partículas) o el error (tinte y sacudida).
- **`split`**: un botón (`Eliminar`) que se divide como una célula en `[Cancelar] [Sí, eliminar]`. Cancelar, Escape o un clic fuera lo vuelven a fundir; confirmar funde ambos en el resultado.

## Movimiento

- **Fusión:** los bordes internos se buscan (`power2.in`), se forma un puente, los externos los alcanzan con la curva swatch (`.38,.49,0,1.5`) y la píldora resultante se aplasta y se asienta con un bamboleo elástico.
- **División:** los bordes externos empujan primero, el cuello se adelgaza, se pasa y se rompe; el goo se enfría para que las píldoras reposen nítidas.
- **Contenido:** al cambiar de estado, el texto viejo se desenfoca y el nuevo entra con pop; la marca o la cruz se dibujan.
- **Huella fija:** el ancho del elemento es el del estado más ancho, así nada alrededor se recoloca.
- **Interrumpible:** cada movimiento parte de donde están las formas.

## HTML / Astro

```html
<mk-fuse-button class="mk-fuse-button"></mk-fuse-button>
<mk-fuse-button class="mk-fuse-button" mode="split" aria-label="Eliminar propuesta.pdf" labels='{"primary":"Eliminar"}'></mk-fuse-button>
<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-fuse-button']);
</script>
```

Los `<button>` escritos dentro son un fallback sin JavaScript: dan las etiquetas (`data-mk-fuse="primary|secondary|confirm"` los nombra; si no, por orden) y se restauran al destruir. Para ejecutar trabajo al confirmar, escucha `mk:confirm` y llama a `event.detail.waitUntil(promesa)`.

## React

```tsx
<FuseButton onConfirm={() => save()} />
<FuseButton mode="split" onConfirm={() => remove(id)} labels={{ primary: 'Eliminar' }} />
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
| --- | --- | --- | --- |
| `mode` | `mode` | `fuse` | `fuse` o `split`. |
| `labels` | `labels` (JSON) | ver abajo | Textos: `primary`, `secondary`, `confirm`, `loading`, `success`, `error`, `prompt`. |
| `onConfirm` | — | — | Se ejecuta al confirmar; una promesa mantiene el spinner; rechazada o `false` muestra el error. |
| `onCancel` | — | — | Se llama al pulsar Cancelar (en `split`, también con Escape o clic fuera). |
| `onStateChange(state)` | — | — | Cada cambio de estado. |
| `resetAfter` | `reset-after` | `1800` | Ms en éxito antes de separarse; `0` se queda hasta `reset()`. |
| `gap` | `gap` | `8` | Px entre las píldoras. |
| `height` | `height` | `44` | Px de alto. |
| `tone` | `tone` | `neutral` (`danger` en `split`) | `danger` pinta la confirmación con el color de error. |
| `align` | `align` | `center` (`end` en `split`) | Dónde se colocan los estados estrechos: `start`, `center` o `end` (se invierte en RTL). |
| `surfaceColor` | `surface-color` | `--mk-surface-4` | Fondo de Cancelar y del botón que abre. |
| `textColor` | `text-color` | `--mk-text` | Texto sobre esa superficie. |
| `primaryColor` | `primary-color` | `--mk-text` (`--mk-error` en danger) | Fondo del botón principal y de la píldora fundida. |
| `primaryTextColor` | `primary-text-color` | `--mk-bg` | Texto del botón principal. |
| `successColor` | `success-color` | `#1f9d5b` | Color del éxito. |
| `gooStrength` | `goo-strength` | `7` | Desenfoque del goo en px; `0` lo desactiva. |
| `duration` | `duration` | `650` | Ms de cada fusión o división (mínimo 200). |
| `disabled` | `disabled` | `false` | Desactiva los botones (cambiar el atributo no reconstruye ni pierde el estado). |

Etiquetas por defecto en `fuse`: Confirmar / Cancelar / Confirmar / Procesando / Hecho / No se pudo. En `split`: Eliminar / Cancelar / Sí, eliminar / Eliminando / Eliminado / No se pudo eliminar; `prompt` por defecto «¿Eliminar? Cancelar o Sí, eliminar». En React, `instanceRef` expone la instancia; los colores, `gap` y `height` se aplican como variables CSS.

## Estados y eventos

`data-mk-state` y el evento `mk:state` (`{ state }`) valen `idle`, `open` (solo `split`), `loading`, `success` o `error`. Tras un error vuelve a `idle` (a `open` en `split`) a los 1,2 s.

- `mk:confirm` (cancelable): antes de confirmar; `preventDefault()` lo aborta. `detail.waitUntil(promesa)` mantiene el spinner hasta que se resuelva; una promesa rechazada o `false` es un error.
- `mk:cancel`: al cancelar (en `fuse`, al pulsar Cancelar; en `split`, al cerrar).
- `mk:state`: en cada cambio de estado.

## Métodos

- `confirm()`: ejecuta el flujo como un clic en el botón de confirmar; devuelve una promesa con `true` si tuvo éxito. Se ignora en `loading`, `success` o `disabled`.
- `open()`: en `split`, abre las dos opciones.
- `cancel()`: vuelve al primer estado (en `split` cierra; tras éxito o error se separa de nuevo). No actúa durante `loading`.
- `reset()`: vuelve a `idle` desde cualquier estado.
- `setDisabled(boolean)`.
- `state`: estado actual.
- `destroy()`: cancela animaciones y temporizadores, devuelve el contenido original y elimina el filtro.

## Variables CSS

`--mk-fuse-height` (2.75rem), `--mk-fuse-gap` (0.5rem), `--mk-fuse-pad` (1.25rem), `--mk-fuse-font-size` (0.9375rem), `--mk-fuse-surface` (`--mk-surface-4`), `--mk-fuse-text` (`--mk-text`), `--mk-fuse-primary` (`--mk-text`), `--mk-fuse-on-primary` (`--mk-bg`), `--mk-fuse-trigger-text`, `--mk-fuse-success` (#1f9d5b), `--mk-fuse-on-success` (#fff), `--mk-fuse-error` (`--mk-error`), `--mk-fuse-on-error`. Internas del dibujo: `--mk-fuse-fill`, `--mk-fuse-ink`, `--mk-fuse-hovered`.

## Accesibilidad

- Son `<button>` reales; un root con `aria-label` o `aria-labelledby` pasa a `role="group"`.
- Una región `role="status"` (`aria-live="polite"`) anuncia cada estado y, al abrir en `split`, el aviso.
- El botón que desaparece sale del orden de tabulación (`hidden`, `aria-hidden`, `tabindex=-1`). Si tenía el foco, pasa al botón resultante (Cancelar al abrir, la píldora fundida al confirmar); un clic también lo enfoca.
- Con dos opciones visibles, las flechas izquierda y derecha mueven el foco entre ellas. En `split`, Escape cierra.
- Durante la carga el botón principal lleva `aria-busy` y `aria-disabled`; con `disabled`, ambos botones lo están.
- Movimiento reducido: los estados cambian al instante, sin goo, sacudida ni partículas.
