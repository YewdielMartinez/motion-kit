# dialog

El diálogo sobre `<dialog>` nativo (foco atrapado, Escape, capa superior). El botón que lo abre se convierte en el diálogo y al cerrar vuelve a él.

- **Abrir desde el botón (morph):** la superficie viaja recortada desde el rect del botón en 0.7 s con la curva signature y toma su color en 0.3 s; el contenido crece como grupo desde la caja del botón con blur 8 → 0. El botón se oculta en 80 ms mientras está "dentro".
- **Elementos compartidos:** `data-mk-shared="titulo"` en una pieza del botón y otra del diálogo: el texto vuela de una a otra (0.7 s al abrir, 0.5 s al cerrar). Ver [Texto que viaja](#texto-que-viaja) para dividirlo por palabras o letras o mezclar dos representaciones.
- **Sin botón en pantalla:** escala .92 → 1 en 0.35 s (`power2.out`).
- **Cerrar:** el diálogo se cierra al instante (el foco vuelve y la página responde) mientras una copia inerte se pliega al botón: forma 0.5 s, contenido con blur → 32 px (`.37,.35,0,1`) y fundido (`.56,.27,0,1`), velo `power3.in`; el botón reaparece 0.3 s tras 0.2 s. Sin botón: escala .9 + blur 32.
- **Líquido** (`variant="liquid"`): dos blobs bajo filtro goo; posición con resorte 144/14 y patada de 2400 px/s, tamaño 0.3 s `cubic(.8,.3,.5,.8)`, radio 0.7 s, contenido `scale 2 → 1` y blur 8 → 0, color 0.4 s tras 0.15 s. Cierre con resorte 130/18.
- **Backdrop:** tinte 0.5 s con la curva signature (`linear()`).
- **Auto-resize:** si el contenido crece o se encoge, la altura se ajusta en 0.45 s (signature).
- **Arrastrar para cerrar:** sigue al puntero a la mitad y encoge (`1 − y/400`); pasados 100 px se cierra donde quedó, si no vuelve con `elastic.out(.5,.5)` 0.5 s. También con la rueda. Ignora controles, áreas con scroll y `[data-mk-no-drag]`.
- **Ventana flotante** (`float="clave"`, escritorio ≥ 680 px): el asa la levanta (la página sigue usable), se mueve con resorte 1100/38 e inercia, se queda dentro de la pantalla, se redimensiona por las esquinas (mín. 320 × 240) y recuerda su sitio. Un clic en el asa la devuelve.
- **Móvil (< 680 px):** pantalla completa, radio 0.
- **Cuerpo largo:** `[data-mk-part="body"]` se desplaza con la barra de [`scroll-area`](../scroll-area/README.md) en lugar de la del sistema. Ocupa solo la caja del cuerpo, entre cabecera y pie, deja libres las esquinas redondeadas y funde los bordes con más contenido.

- **Sheet** (`variant="sheet"`): la hoja sube desde abajo (`y 100% → 0`, 0.72 s `cubic-bezier(.16,1,.3,1)`) y lo marcado con `[data-mk-underlay]` se hunde a escala .98 y opacidad .4 con un resorte 300/30. Al cerrar, una copia inerte cae por debajo de la pantalla y el foco vuelve al instante. No sale del botón. Mientras está abierta, la página no hace scroll.

## HTML / Astro

```html
<button class="mk-button" data-mk-open="crear">Crear proyecto</button>

<mk-dialog id="crear" heading="Crear proyecto" description="Se guarda en tu espacio.">
  <label class="mk-field"><span class="mk-field__label">Nombre</span><input /></label>
  <div data-mk-part="footer">
    <button class="mk-button mk-button--text" data-mk-close>Cancelar</button>
    <button class="mk-button mk-button--primary">Crear</button>
  </div>
</mk-dialog>

<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-dialog']);
</script>
```

Sin `heading`, tus hijos van dentro tal cual si ya usan partes (`data-mk-part="header|body|footer"`), o dentro de un cuerpo si no. Sobre tu propio `<dialog class="mk-dialog">`: `createDialog(dialog, opciones)`.

## React

```tsx
<Dialog.Root variant="liquid" onOpenChange={setOpen}>
  <Dialog.Trigger className="mk-button">Crear</Dialog.Trigger>
  <Dialog.Content>
    <Dialog.Header>
      <div><Dialog.Title>Crear proyecto</Dialog.Title></div>
      <Dialog.Actions><Dialog.Close /></Dialog.Actions>
    </Dialog.Header>
    <Dialog.Body>…</Dialog.Body>
    <Dialog.Footer>…</Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>
```

Las opciones van en `Dialog.Root` (`variant`, `placement`, `float`…). Controlado con `open` + `onOpenChange`, o libre con `defaultOpen`. `Dialog.Trigger` registra su botón como origen.

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `variant` | `variant` | `'morph'` | `'liquid'` para la versión líquida; `'sheet'` para la hoja que sube desde abajo; `'drawer'` desliza desde su lado (`data-mk-drawer`, ver [drawer](../drawer/README.md)) |
| `placement` | `placement` | `'center'` | `'anchor'` junto al botón, `'side'` panel lateral |
| `anchor` | — | caja del origen | Con `placement: 'anchor'`, un elemento o una función que devuelve la caja (`DOMRect`) junto a la que se coloca; se lee al abrir, al redimensionar, al hacer scroll y cuando cambia el tamaño de su contenido ([context-menu](../context-menu/README.md) la usa para el puntero). Un elemento también lo limita a sus ancestros que recortan |
| `anchorPlacement` | — | `'bottom-start'` | Con `placement: 'anchor'`: lado y alineación preferidos; pasa al lado opuesto si no cabe y se desliza a 8 px dentro de la ventana visible |
| `focus` | — | `true` | `false`: abre sin mover el foco ni devolverlo al cerrar; no modal, se muestra como popover manual, se coloca también en teléfonos y se cierra con Escape o un toque fuera |
| `backdrop` | `no-backdrop` | `true` | Velo tintado |
| `closeOnBackdrop` | `persistent` | `true` | Clic fuera cierra |
| `drag` | `no-drag` | `true` | Arrastrar para cerrar |
| `float` | `float="clave"` | `false` | Ventana flotante (necesita un `[data-mk-part="handle"]`; con `heading` se crea) |
| `autoResize` | — | `true` | Ajuste suave de altura |
| `triggers` | (el `id`) | `true` | `[data-mk-open="<id>"]` lo abre |
| `modal` | — | `true` | Modal o no |
| `labels` | `labels` (JSON) y `close-label` | `{ close: 'Cerrar', float: 'Ventana flotante', dock: 'Volver a su sitio' }` | Textos accesibles. En React van en `Dialog.Root`; cambiarlos actualiza en vivo (`setLabels()`) sin reconstruir ni cerrar el diálogo, y `Dialog.Close` los usa |
| `sharedSplit` | `shared-split` | `'none'` | Cómo viajan las piezas `data-mk-shared` que no dicen otra cosa: `'none'` bloque, `'words'`, `'chars'`, `'auto'` o `'fade'` (ver [Texto que viaja](#texto-que-viaja)). En React, en `Dialog.Root`; en `<mk-dialog>` reconstruye el diálogo |
| `sharedStagger` | `shared-stagger` | 0.02 (palabras) · 0.008 (letras) | Segundos entre piezas al dividir |
| — | `shared-fade` | `false` | En `<mk-dialog heading shared>`: el título hace fundido en lugar de viajar |
| `shared` | — | `true`; `false` con `placement: 'side'` y en drawers | Que las piezas `data-mk-shared` viajen entre el origen y el diálogo |
| `closeContent` | — | `'blur'`; `'fade'` con `placement: 'side'` y en drawers; `'none'` con `animateContent: false` | Qué hace el contenido al cerrar: `'blur'` se desvanece, se redondea y se desenfoca 32 px (lo más caro en un panel grande); `'fade'` solo se desvanece; `'none'` sigue a la forma |
| `onAfterClose` | evento `mk:after-close` | — | Cuando termina la animación de cierre (al momento con movimiento reducido). En React, prop de `Dialog.Root` / `Menu.Root` / `Drawer.Root`; siempre usa la función más reciente. No se emite tras `destroy()` |
| `size` | `size` | `md` (400 px) | `sm` 360, `lg` 640, `xl` 960. En React, prop de `Dialog.Content`; cambia en vivo |
| `dividers` | `dividers` | `false` | Línea fina bajo la cabecera y sobre el pie. En React, prop de `Dialog.Content`; cambia en vivo |

`placement: 'side'` conserva 8 px de margen en escritorio y ocupa toda la pantalla por debajo de 680 px. Los paneles laterales y los drawers vienen sin lo más caro para superficies grandes: sin blur del fondo (`--mk-dialog-backdrop-blur` lo devuelve), sin blur del contenido al cerrar y sin texto que viaja; cada cosa se puede activar con su opción.

### Cierre

El cierre se anima sobre el propio `<dialog>`, como el ModalHost de Melonmind: sigue en la capa superior mientras se pliega (sin copia, sin cambio de capa y sin volver a maquetar el contenido), ignora clics y teclas, su `::backdrop` se desvanece y al terminar se cierra de verdad y devuelve el foco. `isOpen`, `mk:closed` y `onClose` llegan al momento; `onAfterClose` / `mk:after-close`, al acabar. Si se vuelve a abrir a mitad del cierre, el cierre se detiene donde está. Una ventana flotante usa la copia inerte de antes. `destroy()` no es un cierre: no llama a `onClose` (en StrictMode React monta dos veces y el diálogo se cerraba solo). Las duraciones están en `TIMING` (`import { TIMING } from '@yewdiel21/motion-kit'`: `TIMING.dialog.close`, `TIMING.sheet.close`).

## Sheet

```html
<main data-mk-underlay>…la página…</main>
<button class="mk-button" data-mk-open="proyecto">Ver proyecto</button>
<mk-dialog id="proyecto" variant="sheet" heading="Private Space">…</mk-dialog>
```

```tsx
<Dialog.Root variant="sheet">
  <Dialog.Trigger>Ver proyecto</Dialog.Trigger>
  <Dialog.Content>…</Dialog.Content>
</Dialog.Root>
```

Ancho hasta `--mk-sheet-max-width` (720px), alto hasta `100dvh − 24px`, radio solo arriba; en el móvil ocupa todo el ancho. Se cierra con Escape, con el fondo, arrastrando hacia abajo o con `[data-mk-close]`. Con movimiento reducido aparece y desaparece sin animar y la página de detrás no cambia. Funciones sueltas: `sheetOpen`, `sheetClose`, `pushUnderlay`, `releaseUnderlay`.

## Texto que viaja

Una pieza del botón (o de la ficha, la fila…) y otra del diálogo con la misma clave `data-mk-shared` se encuentran al abrir y vuelven al cerrar. Viajan como copias inertes (`aria-hidden`, `inert`) en la capa superior; el texto real del diálogo es el que leen los lectores de pantalla y aparece donde aterrizan las copias. Nada de la página se mueve: las piezas se miden con rangos sobre el texto real, sin tocar el DOM.

| Atributo (en la pieza del origen o del diálogo) | Qué hace |
|---|---|
| (ninguno) | El texto entero vuela como un bloque (0.7 s al abrir, 0.5 s al cerrar) |
| `data-mk-shared-split="words"` | Cada palabra vuela de su sitio a su sitio, con 20 ms entre palabras |
| `data-mk-shared-split="chars"` | Cada letra, con 8 ms entre letras |
| `data-mk-shared-split="auto"` | Letras hasta 24 caracteres, palabras si es más largo |
| `data-mk-shared-fade` | Mezcla las dos representaciones mientras la caja se transforma: una copia del origen crece o encoge hacia el diálogo y se desvanece, y una copia del destino llega desde el origen y aparece. Para iconos, avatares o textos distintos (un nombre corto y el título completo). Gana sobre `split` |

- Cada pieza usa su propia caja, tamaño, grosor y color de destino, aunque el texto cambie de tamaño o de renglones; los grosores y colores se interpolan.
- Si el texto no coincide palabra a palabra (otro número de palabras o letras, otras palabras), la pieza hace el fundido en lugar de romperse.
- La separación entre piezas se acorta si hace falta para que todo termine en la misma duración que el diálogo.
- Se puede interrumpir: cerrar a mitad de camino recoge las copias donde están y las devuelve al origen (y al revés). Cerrar sin animación, `destroy()` o un cierre nativo las eliminan y el texto del origen vuelve a verse.
- Con movimiento reducido no hay viaje ni copias: solo las piezas que piden `split` o `fade` aparecen con un fundido de 0.2 s en el diálogo; las demás no cambian.
- El valor por defecto del diálogo (para las piezas que no dicen nada) viene de la opción `sharedSplit` o de `--mk-dialog-shared-split` (`none | words | chars | auto | fade`) puesta en el diálogo o en un ancestro; `sharedStagger` o `--mk-dialog-shared-stagger` (`20ms`, `0.02s`) cambia la separación. La opción tiene prioridad sobre la variable, y el atributo de la pieza sobre las dos.
- Funciones sueltas: `shareInto`, `shareBack`, `releaseShared` (con `SharedOptions`).

```html
<button class="contact-card" data-mk-open="ficha">
  <span class="avatar" data-mk-shared="avatar" data-mk-shared-fade>AM</span>
  <span data-mk-shared="nombre" data-mk-shared-split="words">Ana Martín</span>
  <span data-mk-shared="cargo" data-mk-shared-split="chars">Cardiología</span>
</button>

<mk-dialog id="ficha" shared-split="words">
  <header data-mk-part="header">
    <span class="avatar avatar--lg" data-mk-shared="avatar" data-mk-shared-fade>AM</span>
    <div>
      <h2 data-mk-part="title" data-mk-shared="nombre">Ana Martín</h2>
      <p data-mk-part="description" data-mk-shared="cargo">Cardiología</p>
    </div>
    <div data-mk-part="actions"><button data-mk-part="close"></button></div>
  </header>
  <div data-mk-part="body">…</div>
</mk-dialog>
```

```tsx
<Dialog.Root sharedSplit="words">
  <Dialog.Trigger><span data-mk-shared="nombre">Ana Martín</span></Dialog.Trigger>
  <Dialog.Content>
    <Dialog.Header><Dialog.Title data-mk-shared="nombre">Ana Martín</Dialog.Title></Dialog.Header>
  </Dialog.Content>
</Dialog.Root>
```

Límites: la pieza debe ser un único nodo de texto (si lleva un icono dentro, usa `data-mk-shared-fade`); los campos de formulario (`input`, `textarea`) viajan siempre como bloque; solo las variantes que crecen del botón (`morph`) llevan piezas compartidas.

## Abrir por código

`open()` sin argumento crece desde el control pulsado en el último segundo (aunque el toque no le diera el foco, como en iOS), o desde el que tiene el foco; `open(elemento)` lo fija y `open(null)` aparece sin origen. En React, `Dialog.Root` y `Menu.Root` aceptan `anchor` (ref o elemento) para cuando `open` cambia sin Trigger.

## Controles y eventos

`open(origen?)`, `close()`, `toggle(origen?)`, `float()`, `dock()`, `isOpen`, `isFloating`, `destroy()`.
Eventos que burbujean desde el `<dialog>`: `mk:open` (`detail.origin`), `mk:close` (cancelable; `detail.inPlace` tras un arrastre), `mk:closed`.
Cualquier `[data-mk-part="close"]` o `[data-mk-close]` dentro lo cierra.

## Personalización

Cada variable se lee donde se usa, con el valor de siempre como respaldo: funciona puesta en el `<mk-dialog>`, en cualquier ancestro (también en `:root`) o en el propio `<dialog>`, y llega a la copia que se pliega al cerrar. Sin tocar nada el aspecto no cambia.

| Variable | Por defecto | Qué cambia |
|---|---|---|
| `--mk-dialog-width` | 400px (`size`) | Ancho; tiene prioridad sobre `size`. En `placement="side"` es 440px |
| `--mk-dialog-max-height` | `min(88dvh, 100dvh − 32px)` | Alto máximo |
| `--mk-dialog-padding` | 24px | Relleno de cabecera, cuerpo y pie |
| `--mk-dialog-radius` | 40px (`--mk-radius-dialog`) | Radio de las esquinas |
| `--mk-dialog-bg` | `--mk-surface-2` | Superficie |
| `--mk-dialog-color` | `--mk-text` | Texto |
| `--mk-dialog-muted` | `--mk-muted` | Descripción y botón de cerrar |
| `--mk-dialog-border` | 0 | Borde (por ejemplo `1px solid var(--mk-outline-soft)`) |
| `--mk-dialog-shadow` | `0 24px 64px -16px rgb(0 0 0 / .35)` | Sombra |
| `--mk-dialog-title-size` | 24px | Tamaño del título (`--mk-dialog-title-weight`: su grosor) |
| `--mk-dialog-divider` | `--mk-outline-soft` | Color de las líneas con `dividers` |
| `--mk-dialog-header-divider`, `--mk-dialog-footer-divider` | 0 (con `dividers`, 1px sólida) | Línea completa (`1px solid …`) bajo la cabecera / sobre el pie, también sin `dividers` |
| `--mk-dialog-close-size` | 40px | Botón de cerrar y asa flotante |
| `--mk-dialog-close-hover` | `currentColor` al 10 % | Fondo al pasar sobre ellos |
| `--mk-dialog-scrim` | `--mk-scrim` al 32 % | Velo completo (un color con su opacidad); `--mk-dialog-scrim-color` y `--mk-dialog-scrim-amount` (32%) cambian cada parte |
| `--mk-dialog-backdrop-blur` | 4px | Desenfoque de la página tras el velo |
| `--mk-sheet-max-width` | 720px | Ancho de la hoja (`variant="sheet"`) |

```html
<mk-dialog id="ajustes" heading="Ajustes" size="lg" dividers style="--mk-dialog-radius: 20px; --mk-dialog-bg: var(--mk-surface-1)">…</mk-dialog>
```

## Accesibilidad

`<dialog>` nativo: foco atrapado, Escape, fondo inerte. El título (`data-mk-part="title"`) nombra el diálogo y la descripción lo describe. El foco va al primer campo al abrir y vuelve al botón al cerrar. Con movimiento reducido abre y cierra sin viaje ni arrastre.
