# magnify-dock

Dock de iconos al estilo macOS. Al mover el puntero, los iconos cercanos crecen desde la línea base con una caída en coseno, empujan a sus vecinos y el estante se ensancha por los dos lados. Una etiqueta en píldora aparece sobre el icono, y al abrir una app esta rebota dos veces y un punto de acento la marca como abierta.

Origen: movimiento propio con el lenguaje del kit. El aumento sigue al puntero con `gsap.quickTo` (0,14 s, `power3.out`), la etiqueta entra con `EASE.pop` (0,3 s) y viaja entre iconos con `EASE.swatch` (0,32 s), y la activación usa los valores de `press` (.95 × .9). Todo son `transform`: el reposo se mide una vez y no hay layout por fotograma. El puntero se proyecta sobre la disposición en reposo, así que el icono bajo el puntero se queda bajo el puntero, también en los extremos, sin temblores.

## HTML / Astro

```html
<mk-magnify-dock class="mk-magnify-dock" label="Apps" magnification="1.8">
  <button data-label="Archivos" data-value="archivos" data-open><span class="mk-icon">folder</span></button>
  <button data-label="Notas" data-value="notas"><span class="mk-icon">edit_note</span></button>
  <hr />
  <a href="/papelera" data-label="Papelera"><span class="mk-icon">delete</span></a>
</mk-magnify-dock>
<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-magnify-dock']);
</script>
```

Cada `<a>` o `<button>` hijo directo es un icono y cada `<hr>` un separador. Para dar color a un icono, envuelve su contenido en `<span data-mk-dock-tile style="--mk-magnify-dock-tile: …">`; si no, el motor crea ese envoltorio y lo quita al destruirse.

## React

```tsx
<MagnifyDock
  items={[
    { label: 'Archivos', value: 'archivos', icon: 'folder' },
    { label: 'Notas', value: 'notas', icon: 'edit_note' },
    { label: '', separator: true },
    { label: 'Papelera', icon: <TrashIcon /> },
  ]}
  open={abiertas}
  onSelect={({ value }) => abrir(value)}
/>
```

`icon` admite un nombre de Material Symbols o cualquier nodo. Tamaños y colores son variables CSS: cambiarlos no reinicia el motor. Las opciones de comportamiento lo recrean y conservan las apps abiertas. Usa `items`; si pasas `children`, deben ser estáticos, porque el motor los envuelve.

## Vanilla

```ts
const dock = createMagnifyDock(document.querySelector('.dock'), { position: 'left', onSelect: console.log });
dock.setOpen('notas', false);
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `items` | `items` (JSON) | — | Iconos: `label`, `icon`, `value`, `href`, `open`, `disabled`, `tile`, `color`, `separator`. Sin ellos usa los hijos (`data-label`, `data-value`, `data-open`). |
| `position` | `position` | `'bottom'` | Borde de la pantalla: `bottom` es horizontal; `left` y `right`, verticales. |
| `magnification` | `magnification` | `1.8` | Tamaño del icono bajo el puntero, en veces el tamaño base (de 1 a 3). |
| `distance` | `distance` | `140` | Alcance del aumento en px, de centro a centro. |
| `baseSize` | `base-size` | `48` | Tamaño de cada icono en px (`--mk-magnify-dock-size`). |
| `gap` | `gap` | `6` | Espacio entre iconos en px (`--mk-magnify-dock-gap`). |
| `panelPadding` | `panel-padding` | `8` | Relleno del estante en px (`--mk-magnify-dock-padding`). |
| `spring` | `spring` | `0.14` | Segundos que tarda el aumento en seguir al puntero; `0` es al instante. |
| `labelPosition` | `label-position` | `'auto'` | `auto` saca la etiqueta hacia donde crecen los iconos. También el lado contrario o `none`. Un lado que no corresponde a esa orientación equivale a `auto`. |
| `variant` | `variant` | `'glass'` | `glass` (translúcido con desenfoque) o `solid` (superficie tonal). |
| `indicator` | `indicator` | `true` | Marca las apps abiertas con un punto. Con `false` no se guarda nada como abierto y cada activación es un lanzamiento. |
| `bounce` | `bounce` | `true` | Rebote de lanzamiento; con `false` solo hay `press`. |
| `open` | `open` (lista) | — | Valores de las apps abiertas; sustituye a `data-open`. |
| `label` | `label` | `'Dock'` | Nombre accesible de la barra. |
| `openLabel` | `open-label` | `'abierta'` | Se añade al nombre accesible de una app abierta. |
| `onSelect(detail)` | — | — | Al activar un icono: `{ value, label, index, launched, open }`. `launched` indica si se acaba de abrir. |

En React, además: `defaultOpen`, `radius` y los colores `panelColor`, `borderColor`, `tileColor`, `iconColor`, `indicatorColor`, `labelColor` y `labelTextColor`. Con `open` el componente sincroniza las apps abiertas cuando la lista cambia.

## API

`setOpen(value, open = true)` pone o quita el punto. `launch(value)` activa un icono como un clic. `refresh()` vuelve a medir. `open` devuelve los valores abiertos. `destroy()` lo deshace todo. El elemento `<mk-magnify-dock>` expone `setOpen`, `launch` y `open`.

## Eventos

`mk:select` con `{ value, label, index, launched, open }`.

## Variables CSS

| Variable | Qué controla |
|---|---|
| `--mk-magnify-dock-size` | Tamaño de los iconos (48 px). |
| `--mk-magnify-dock-gap` | Espacio entre iconos (6 px). |
| `--mk-magnify-dock-padding` | Relleno del estante (8 px). |
| `--mk-magnify-dock-radius` | Radio del estante (24 px). |
| `--mk-magnify-dock-panel` | Estante (`--mk-surface-3` al 62 %; `--mk-surface-2` en `solid`). |
| `--mk-magnify-dock-border` | Filo del estante y separadores (`--mk-text` al 11 %). |
| `--mk-magnify-dock-tile` | Fondo de los iconos (degradado de `--mk-surface-5` a `--mk-surface-3`). |
| `--mk-magnify-dock-icon` | Glifos (`--mk-text`). |
| `--mk-magnify-dock-dot` | Punto de app abierta (`--mk-accent`). |
| `--mk-magnify-dock-label` | Fondo de la etiqueta (`--mk-glass-inverse`). |
| `--mk-magnify-dock-label-text` | Texto de la etiqueta (`--mk-on-glass-inverse`). |

El motor escribe `--mk-dock-k` en cada icono: la escala actual, con la que el punto y el anillo de foco conservan su tamaño. Hay que dejar espacio libre hacia donde crecen los iconos: un contenedor con `overflow: hidden` recorta el aumento y la etiqueta.

## Accesibilidad

La raíz es un `role="toolbar"` con foco itinerante: Tab entra en el dock, las flechas Izquierda y Derecha (Arriba y Abajo en vertical), Inicio y Fin se mueven por los iconos activos, y Enter o Espacio los activan, también en enlaces. El foco de teclado aumenta el icono como un puntero centrado en él y muestra su etiqueta. Cada icono se nombra con `data-label`, y las apps abiertas añaden `openLabel`. La etiqueta visual es decorativa (`aria-hidden`).

En tacto no hay aumento por hover: un toque presiona, rebota y muestra la etiqueta 1,2 s.

Con movimiento reducido el aumento y la etiqueta aparecen sin transición, y no hay rebote ni `press`: el punto de abierta y todas las funciones se conservan. `destroy()` libera tweens, ticker, listeners, observer y timers, y devuelve el marcado original.
