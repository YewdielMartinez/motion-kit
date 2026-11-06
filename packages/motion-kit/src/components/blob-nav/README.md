# blob-nav

Barra en píldora cuyo elemento elegido vive dentro de un blob brillante que salta al siguiente como un líquido. Funciona como navegación (enlaces con `aria-current`) o como pestañas (`role="tab"`, `aria-selected`, foco itinerante).

## Movimiento

- **Salto:** el borde delantero del blob llega primero al nuevo elemento con la curva swatch (`.38,.49,0,1.5`), mientras el blob se adelgaza y se eleva un poco sobre la barra. El borde trasero se suelta un 16 % más tarde y deja una gota que se estrangula y desaparece.
- **Aterrizaje:** el blob se aplasta y se asienta con un bamboleo elástico; salpican gotas alrededor que caen de nuevo dentro (`particleCount`).
- **Efecto gooey:** un filtro de desenfoque más umbral de alfa (`goo.ts`) funde las formas solo en la capa del blob; las etiquetas siguen nítidas y se cruzan al color inverso cuando llega el blob. En reposo el filtro se quita y los bordes quedan limpios.
- **Reelegir el mismo elemento:** un pequeño apretón elástico indica «ya estás aquí».
- **Interrupción:** pulsar a mitad de vuelo reorienta el salto desde donde está el blob; las gotas pendientes se disuelven.
- Si cambia el tamaño de la barra o cargan las fuentes, el blob se recoloca.

## HTML / Astro

```html
<mk-blob-nav class="mk-blob-nav" label="Principal">
  <a href="/">Inicio</a>
  <a href="/trabajo">Trabajo</a>
  <a href="/contacto">Contacto</a>
</mk-blob-nav>
<mk-blob-nav class="mk-blob-nav" mode="tabs" items='[{"label":"Resumen"},{"label":"Detalle"}]'></mk-blob-nav>
<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-blob-nav']);
</script>
```

Los enlaces, botones o elementos con `data-mk-blob-nav-item` del root son los items; si no hay ninguno, se construyen desde `items`. Sin ninguno de los dos, no hace nada. Escucha `mk:change` y llama a `event.detail.originalEvent.preventDefault()` si no quieres que el enlace navegue.

## React

```tsx
<BlobNav items={[{ label: 'Inicio', href: '/' }, { label: 'Trabajo', href: '/trabajo' }]} onChange={(i, item) => go(item)} />
<BlobNav mode="tabs" items={tabs} active={tab} onChange={(i) => setTab(i)} />
```

Con `href` y en modo `nav` se dibujan enlaces; en caso contrario, botones. `active` es el índice controlado y `unstyled` omite las clases del kit.

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
| --- | --- | --- | --- |
| `items` | `items` (JSON) | — | Construye los items si el root no tiene: `{ label, href? }`. |
| `initialActive` | `initial-active` | el marcado con `aria-current`/`aria-selected`, si no `0` | Índice elegido al empezar (se ajusta al rango; un elemento deshabilitado se salta). |
| `mode` | `mode` | `nav` | `nav`: enlaces con `aria-current`. `tabs`: `tablist` con `aria-selected` y foco itinerante. |
| `label` | `label` | `Principal` (`Secciones` en tabs) | Nombre accesible si el root no trae `aria-label` ni `aria-labelledby`. |
| `particleCount` | `particle-count` | `15` | Gotas al aterrizar (0 = ninguna, máximo 40). |
| `particleDistances` | `particle-distances` (`"90, 10"`) | `[90, 10]` | Hasta dónde salen las gotas y a qué distancia del centro vuelven, en px. |
| `particleR` | `particle-r` | `100` | Giro de las gotas al volver, en grados. |
| `animationTime` | `animation-time` | `600` | Duración del salto en ms (mínimo 150). |
| `timeVariance` | `time-variance` | `300` | Tiempo extra aleatorio por gota, en ms. |
| `colors` | `colors` (`"#fff, #ccc"`) | color del blob y un toque de acento | Tintes de las gotas, por turnos. El primero también fija `--mk-blob-nav-particle`. |
| `blobColor` | `blob-color` | `--mk-text` | Color del blob. |
| `textColor` | `text-color` | `--mk-muted` | Texto de los demás items. |
| `activeTextColor` | `active-text-color` | `--mk-bg` | Texto del item elegido, sobre el blob. |
| `barColor` | `bar-color` | `--mk-surface-3` | Fondo de la barra. |
| `height` | `height` | `40` | Alto de cada item en px. |
| `gooStrength` | `goo-strength` | `6` | Desenfoque del goo en px; `0` lo desactiva. |
| `onChange(index, item)` | — | — | Cuando se elige otro item (clic, teclado o `select(…, true)`). |

Cambiar un atributo del custom element reconstruye el motor y conserva el item elegido (salvo que cambie `initial-active`). En React, `instanceRef` expone la instancia.

## Eventos

`mk:change` (burbujea) con `detail`: `{ index, item, element, originalEvent? }`. `originalEvent` es el clic o la tecla que eligió el item; `preventDefault()` evita que un enlace navegue.

## Métodos

- `select(index, notify = false)`: elige un item con animación; con `notify = true` llama a `onChange` y emite `mk:change`. Ignora índices fuera de rango, el item ya elegido (solo da el apretón) y los deshabilitados. En el custom element, `el.select(index)`.
- `index`: índice elegido.
- `items`: copia de la lista de elementos.
- `destroy()`: quita la capa del blob, las gotas, el filtro, atributos y variables, y los items creados desde `items`.

## Variables CSS

`--mk-blob-nav-height` (2.5rem), `--mk-blob-nav-pad` (0.3125rem), `--mk-blob-nav-bar` (`--mk-surface-3`), `--mk-blob-nav-border` (`--mk-outline-soft`), `--mk-blob-nav-blob` (`--mk-text`), `--mk-blob-nav-text` (`--mk-muted`), `--mk-blob-nav-hover-text` (`--mk-text`), `--mk-blob-nav-active-text` (`--mk-bg`), `--mk-blob-nav-particle`, `--mk-blob-nav-particle-2`, `--mk-blob-nav-font-size` (0.9375rem; 0.875rem en pantallas estrechas). El motor escribe `--mk-blob-nav-arrive` (duración del cruce de color).

## Accesibilidad

- `nav`: un `<nav>` (o un root con `role="navigation"`) con enlaces y `aria-current="page"` en el elegido (`true` si es un botón). Las flechas, Inicio y Fin mueven el foco; Intro sigue el enlace.
- `tabs`: `role="tablist"`, cada item `role="tab"` con `aria-selected` y `tabindex` itinerante (`0` el elegido, `-1` el resto). Flechas (izquierda/arriba y derecha/abajo, con vuelta al extremo), Inicio y Fin eligen al mover el foco. En elementos que no son botón ni enlace, Intro y Espacio eligen.
- Los items deshabilitados (`disabled` o `aria-disabled="true"`) se saltan y no se pueden elegir.
- La capa del blob es `aria-hidden`.
- Movimiento reducido: el blob se coloca al instante, sin salto, gotas ni goo; la selección y el teclado funcionan igual.
