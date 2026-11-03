# scroll-area

Área desplazable con barras propias del kit en lugar de la barra del sistema. El desplazamiento sigue siendo el nativo: teclado, tacto, inercia, `scroll-snap` y buscar en la página funcionan como siempre.

Origen: Melonmind oculta las barras nativas (`::-webkit-scrollbar { display: none }`) y no tiene barra visible. Esta barra se construye con su lenguaje: píldoras, superficies tonales y sus curvas.

- **Reposo:** una píldora de 6 px (el texto al 32 %) que aparece al pasar el puntero o al desplazarte y se desvanece 0,9 s después.
- **Hover:** sobre la barra aparece un carril tonal y la píldora crece a 10 px con la curva swing (`.38,.49,0,1.5`).
- **Arrastre:** al agarrarla se presiona (curva click), toma el acento y sigue al puntero sin suavizado.
- **Clic en el carril:** desliza hasta ese punto (0,6 s, curva signature). La rueda, un toque, una tecla u otro agarre lo cortan.
- **Bordes y volver arriba:** los bordes con más contenido se funden. Con `backToTop`, una píldora tonal entra con pop cuando has bajado una pantalla.

## HTML / Astro

```html
<mk-scroll-area class="mk-scroll-area" style="height: 20rem" label="Notas" back-to-top>
  <article>…contenido largo…</article>
</mk-scroll-area>
<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-scroll-area']);
</script>
```

El contenido se envuelve en un viewport `[data-mk-scroll-viewport]`; al destruirlo vuelve a su sitio.

## React

```tsx
<ScrollArea style={{ height: 320 }} label="Notas" backToTop onScroll={({ y }) => setRead(y)}>
  <article>…</article>
</ScrollArea>
```

## Vanilla

```ts
const area = createScrollArea(document.querySelector('.panel'), { axis: 'y' });
area.scrollTo({ top: 0 });
// Con un scroller que ya existe dentro de la raíz (no se envuelve nada):
createScrollArea(dialog, { viewport: dialog.querySelector('.list'), focusable: false, decorative: true });
```

**El área necesita una altura (`height` o `max-height`).** Si el contenido cabe, no se muestra ninguna barra.

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `visibility` | `visibility` | `'hover'` | `hover`: al pasar el puntero por el área o al desplazarte. `scroll`: solo al desplazarte. `always`: siempre que haya desbordamiento. Con el puntero encima, la barra siempre se ve. |
| `axis` | `axis` | `'both'` | `y`, `x` o `both`. Cada barra solo aparece si su eje desborda. |
| `idle` | `idle` | `900` | ms antes de ocultarse. |
| `fade` | `fade` | `true` | Funde los bordes con contenido oculto hasta 24 px. `false` lo quita; un número fija la profundidad. |
| `backToTop` | `back-to-top` | `false` | Botón «Volver arriba». `true`: aparece tras bajar una altura del área; un número: tras esos px. |
| `label` | `label` | — | Nombre accesible; el viewport pasa a ser una `region`. |
| `focusable` | `focusable` | `true` | El viewport entra en el orden de Tab para desplazarlo con el teclado. `false` si su contenido ya recibe foco (un menú). |
| `decorative` | `decorative` | `false` | Saca las barras del árbol accesible: dentro de un `menu` o `listbox`, cuyos hijos deben ser sus opciones. |
| `viewport` | — | — | Un scroller que ya existe dentro de la raíz; se usa tal cual. |
| `onScroll({ x, y })` | — | — | Progreso de cada eje, de 0 a 1. |

## API

`scrollTo({ top, left }, { animate = true })` desliza (salta con `animate: false` o con movimiento reducido). `refresh()` vuelve a medir. `viewport` es el elemento que se desplaza. `destroy()` lo deshace todo.

## Eventos

`mk:scroll` con `{ x, y }`.

## Variables CSS

| Variable | Qué controla |
|---|---|
| `--mk-scroll-thumb` | Píldora en reposo (texto al 32 %). |
| `--mk-scroll-thumb-hover` | Píldora con el puntero encima (48 %). |
| `--mk-scroll-thumb-active` | Píldora mientras se arrastra (el acento). |
| `--mk-scroll-rail` | Carril tonal (6 %). |
| `--mk-scroll-inset` | Distancia de los extremos de la barra a las esquinas (6 px). Súbela en contenedores muy redondeados. |

El motor escribe `--mk-scroll-fade-top/right/bottom/left` en el viewport y `--mk-scroll-view-top/right/bottom/left` en las barras: las barras siguen la caja del viewport aunque la raíz sea más grande (una paleta con campo y pie, el cuerpo de un diálogo).

## Accesibilidad

- **Viewport:** desplazamiento nativo y `tabindex="0"`; con `label` es una región con nombre. Al enfocarlo con el teclado, el área muestra un anillo de acento.
- **Barras:** `role="scrollbar"` con `aria-controls`, `aria-orientation` y `aria-valuenow` (0–100). No son paradas de Tab: el teclado desplaza el viewport.
- **Volver arriba:** es un `<button>` con nombre. Si desaparece mientras tiene el foco, el foco pasa al área.
- **Tacto:** se arrastra la píldora con `touch-action: none` y se mantiene la inercia del sistema.
- **Movimiento reducido:** sin crecimientos, fundidos animados ni deslizamientos; la barra salta a su sitio y todo sigue funcionando.

`destroy()` mata las animaciones, suelta la captura del puntero, limpia temporizadores, observadores y eventos, quita las barras y devuelve el contenido.
