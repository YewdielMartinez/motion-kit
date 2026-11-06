# fuse-button

Botones en píldora que se funden en uno como un líquido y vuelven a separarse. Dos botones `<button>` reales flotan sobre una capa de blobs con el filtro gooey del kit (`blob-nav/goo.ts`): solo los blobs se funden, las etiquetas siguen nítidas. Tres modos:

- **`fuse`** (por defecto): `[Cancelar] [Confirmar]`. Al confirmar se funden en una sola píldora con spinner, y después «Hecho» (marca dibujada y partículas) o el error (tinte y sacudida).
- **`split`**: un botón (`Eliminar`) que se divide como una célula en `[Cancelar] [Sí, eliminar]`. Cancelar, Escape o un clic fuera lo vuelven a fundir; confirmar funde ambos en el resultado.
- **`bloom`**: un botón del que nace el contenido como un líquido: las fotos salen al pulsar «Subir 5 fotos», las personas a las que llega «Responder a todos» u otras opciones. Ver [Modo bloom](#modo-bloom).

## Movimiento

- **Fusión:** los bordes internos se buscan (`power2.in`), se forma un puente, los externos los alcanzan con la curva swatch (`.38,.49,0,1.5`) y la píldora resultante se aplasta y se asienta con un bamboleo elástico.
- **División:** los bordes externos empujan primero, el cuello se adelgaza, se pasa y se rompe; el goo se enfría para que las píldoras reposen nítidas.
- **Contenido:** al cambiar de estado, el texto viejo se desenfoca y el nuevo entra con pop; la marca o la cruz se dibujan.
- **Huella fija:** el ancho del elemento es el del estado más ancho, así nada alrededor se recoloca.
- **Interrumpible:** cada movimiento parte de donde están las formas.

## Modo bloom

Una píldora principal (con `sublabel` opcional, p. ej. «17 personas»), botones secundarios a su lado si se piden y un panel que nace de ella.

- **Apertura:** el borde delantero del panel se estira fuera del botón como un líquido (el goo de `blob-nav/goo.ts`, solo en la capa de formas: textos e imágenes siguen nítidos), después se abren sus lados. Cada elemento sale del botón con un escalonado y viaja a su sitio sobre un resorte: primero sube y después se abre, como una gota del panel que se condensa en su propia píldora al llegar. El contenido aparece al final del viaje. Cuando todo se asienta el goo se enfría, el puente con el botón se rompe y todo reposa nítido. Un botón redondo de cerrar brota de la fila.
- **Cierre:** lo mismo al revés: los elementos vuelven al botón y el panel se derrite. Todo son resortes con destino, así que cualquier movimiento se puede interrumpir y parte de donde están las formas, con su velocidad.
- **Disposición (`layout`):** `list` (píldoras; una lista que no cabe toma más columnas y después se compacta), `grid` (dos columnas) o `stack` (fotos abiertas en abanico con un leve giro; la que tiene el puntero o el foco se levanta y las demás se apartan).
- **Lado (`side`):** `top`, `bottom` o `auto`. Se gira cuando el otro lado tiene el sitio, se desliza para no salir de ningún ancestro que recorte (`overflow`) ni de la ventana y, si no cabe en ninguno, la lista se desplaza dentro con la barra del kit (`scroll-area`).
- **Disparador (`trigger`):** `click` abre con la primera activación y confirma con la segunda. `hold` enseña el panel mientras se mantiene pulsado: soltar sobre el botón confirma; salir del botón lo arma para cancelar (el texto pasa a «Suelta para cancelar» y el panel se recoge un poco) y soltar fuera cancela; un toque corto se queda abierto como un clic.
- **Quitar:** con `removable`, cada elemento lleva su botón de quitar (también Supr o Retroceso). Se pliega con `collapse`, los demás viajan a su nuevo sitio y las cifras de las etiquetas ruedan con `rollDigits`.
- **Elegir:** con `selectable`, cada elemento es un botón (`aria-pressed`); elegir llama a `onSelect` y cierra (salvo `closeOnSelect: false`).
- **Confirmar:** los elementos vuelven al botón, la fila se funde en la píldora del resultado y sigue el flujo de los otros modos (carga, éxito con marca y partículas, error con sacudida, que vuelve a abrir el panel). `detail.progress(0…1)` llena la píldora y escribe `{percent}`.

```html
<mk-fuse-button class="mk-fuse-button" mode="bloom" layout="stack" icon="upload"
  items='[{"id":"a","label":"sierra.jpg","image":"/fotos/sierra.jpg","removable":true}]'
  labels='{"primary":"Sin fotos|Subir {count} foto|Subir {count} fotos","loading":"Subiendo {percent} %"}'></mk-fuse-button>
<script>
  el.addEventListener('mk:confirm', (event) => event.detail.waitUntil(subir(event.detail.progress)));
</script>
```

```tsx
<FuseButton
  mode="bloom"
  items={personas}
  columns={2}
  secondary={[{ id: 'reply', label: 'Responder', icon: 'reply' }]}
  labels={{ primary: 'Responder a todos', sublabel: '{count} personas', header: 'Llega a {count} personas' }}
  onConfirm={() => enviar()}
  onRemove={(item, quedan) => setPersonas(quedan)}
/>
```

**Elementos (`items`):** `{ id, label, sublabel?, image?, initials?, icon?, tone?: 'default' | 'warn', removable?, count?, color? }`. `image` es el avatar en las píldoras y toda la tarjeta en `stack`; sin imagen, `initials` o la primera letra; `icon` es un nombre de Material Symbols (necesita su fuente) o un `<svg>`. `tone: 'warn'` pinta la segunda línea con el color de aviso y, mientras haya alguno, también el título. `count` es lo que suma a `{count}` (una lista de 12 personas suma 12; por defecto 1).

**Textos:** en `labels`, `primary`, `sublabel`, `header` y `loading` admiten `{count}` (suma de los elementos) y `{percent}` (progreso); la cifra rueda al cambiar. `"uno|varios"` o `"ninguno|uno|varios"` eligen la forma según la cuenta. Además: `confirm` (el texto de la píldora abierta; por defecto el mismo), `empty`, `release` (Suelta para cancelar), `close` (Cerrar), `remove` (Quitar {label}), `removed` ({label} quitado. Quedan {count}.), `selected` ({label} elegido) y `prompt` (lo que se anuncia al abrir).

| Opción | Atributo | Por defecto | Qué hace |
| --- | --- | --- | --- |
| `items` | `items` (JSON) | `[]` | Lo que sale del botón. Cambiar el atributo o llamar a `setItems()` no reconstruye: los que siguen viajan a su sitio. |
| `layout` | `layout` | `list` | `list`, `grid` o `stack`. |
| `trigger` | `trigger` | `click` | `click` o `hold`. |
| `side` | `side` | `auto` | `top`, `bottom` o `auto` (prefiere arriba). |
| `columns` | `columns` | 1 en `list`, 2 en `grid` | Columnas de píldoras. Sin fijarlo, una lista que no cabe toma más. |
| `secondary` | `secondary` (JSON) | — | Botones al lado: `{ id, label, icon? }`. Con icono, se quedan en el icono si la fila no cabe. |
| `closeButton` | `close-button` | `true` | El botón redondo de cerrar. |
| `icon` | `icon` | — | Icono del botón principal. |
| `selectable` | `selectable` | `false` | Elegir un elemento llama a `onSelect`. |
| `closeOnSelect` | `close-on-select` | `true` | Elegir cierra el panel. |
| `onSelect(item)`, `onRemove(item, items)`, `onSecondary(id)` | — | — | Elegir, quitar, botón secundario. |
| `panelColor` | `panel-color` | `--mk-surface-3` | Fondo del panel. |
| `itemColor` | `item-color` | `--mk-surface-1` | Fondo de las píldoras. |
| `warnColor` | `warn-color` | `--mk-error` | Color de los avisos. |

En bloom `gooStrength` vale 10, la altura 48 px (`--mk-fuse-height: 3rem`) y `align` es `end` (la fila se pega al final de su huella). Eventos: `mk:select` y `mk:remove` (`{ id, item, items, count }`), `mk:secondary` (`{ id }`). Métodos: `open()`, `cancel()`, `setItems(items)`, `remove(id)` (`removeItem(id)` en el elemento, que ya tiene su `remove()`), `setProgress(0…1)`, `items`. Variables: `--mk-fuse-panel`, `--mk-fuse-item`, `--mk-fuse-warn`, `--mk-fuse-item-height` (3.25rem), `--mk-fuse-tile-width` (5.5rem) y `--mk-fuse-tile-height` (7rem).

**Accesibilidad en bloom:** el botón principal lleva `aria-expanded` y `aria-controls` (el panel, un `role="group"` con nombre). Las flechas arriba y abajo pasan del botón a los elementos y se mueven por filas y columnas; izquierda y derecha, uno a uno; Inicio y Fin; pasar el borde junto al botón vuelve a él. Escape, un clic fuera, sacar el foco o el botón de cerrar lo cierran, y el foco vuelve al botón. La región `aria-live` anuncia al abrir, al quitar, al elegir y cada estado. Con todos los elementos quitados el botón queda `aria-disabled` y el panel lo dice. Movimiento reducido: sin goo ni viajes, los estados cambian al instante y todo funciona igual.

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
| `mode` | `mode` | `fuse` | `fuse`, `split` o `bloom`. |
| `labels` | `labels` (JSON) | ver abajo | Textos: `primary`, `secondary`, `confirm`, `loading`, `success`, `error`, `prompt`. |
| `onConfirm(detail)` | — | — | Se ejecuta al confirmar (recibe `waitUntil` y `progress`); una promesa mantiene el spinner; rechazada o `false` muestra el error. |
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
