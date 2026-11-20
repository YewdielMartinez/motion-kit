# branch-nav

Menú en árbol para documentación o ajustes. Un raíl recorre el lado izquierdo con una marca junto a la sección activa, y bajo cada sección abierta sale un tronco con una rama curva por hijo. La línea de acento viaja dibujándose hasta el hijo activo.

Origen: tiempos y curvas del kit, `press` y `shake` de `src/motion/micro.ts`, curva `EASE.inOut` en el viaje, `EASE.swatch` en la marca y `EASE.signature` al desplegar. Las líneas son trazos SVG de un color sólido, así que las uniones no se oscurecen.

- **Selección:** el valor cambia al instante. La línea se retrae de la rama anterior hasta donde se separan las dos rutas, sigue por el tronco y entra en la nueva (`drawDuration`). Se puede interrumpir desde cualquier punto y el icono nuevo rebota al llegar.
- **Cambio de sección:** la línea se retrae del todo, la marca del raíl se desliza estirándose y la línea se dibuja en la sección nueva.
- **Plegado:** al pulsar una cabecera, las filas se funden con blur mientras el grupo se cierra y las líneas se recogen (`foldDuration`). Al desplegar, las líneas crecen hacia abajo. Una sección sin hijos es una hoja y selecciona.
- **Hover y foco:** la etiqueta se aclara y su rama se tiñe. El chevrón solo aparece con el puntero o el foco, y se queda visible en las secciones plegadas.
- **Deshabilitado:** un hijo con `disabled` no selecciona y tiembla al pulsarlo.
- **Vacío:** sin secciones se muestra `emptyText`.

## HTML / Astro

Con una lista anidada, que además se ve como menú simple antes de que arranque el motor:

```html
<mk-branch-nav class="mk-branch-nav" label="Documentación">
  <ul>
    <li data-open>
      <span>Primeros pasos</span>
      <ul>
        <li><a href="/instalacion" data-value="instalacion" aria-current="page"><span class="mk-icon">download</span>Instalación</a></li>
        <li><button type="button" data-value="temas" data-icon="palette">Temas</button></li>
        <li><button type="button" data-value="beta" aria-disabled="true">Beta</button></li>
      </ul>
    </li>
    <li><a href="/novedades" data-value="novedades">Novedades</a></li>
  </ul>
</mk-branch-nav>
<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-branch-nav']);
</script>
```

| En el marcado | Qué significa |
|---|---|
| `<li>` con `<ul>` dentro | Sección plegable. La etiqueta es su primer elemento (o su texto). |
| `<li>` sin `<ul>` | Hoja: selecciona. |
| `data-open` en el `<li>` | Sección abierta al empezar. |
| `data-value` | Valor del elemento. Sin él, su `href` o un slug de la etiqueta. |
| `data-icon` o `<span class="mk-icon">` | Icono del hijo. |
| `aria-current` o `data-active` | Elemento activo al empezar. |
| `aria-disabled="true"`, `disabled` o `data-disabled` | Elemento deshabilitado. |

El motor oculta esa lista y dibuja la suya; `destroy()` la devuelve tal cual. También acepta los datos en JSON:

```html
<mk-branch-nav class="mk-branch-nav" items='[{"label":"Ayuda","value":"ayuda"}]'></mk-branch-nav>
```

## React

```tsx
<BranchNav
  items={[
    {
      label: 'Primeros pasos',
      children: [
        { value: 'instalacion', label: 'Instalación', icon: 'download' },
        { value: 'temas', label: 'Temas', icon: 'palette', href: '/temas' },
      ],
    },
    { label: 'Novedades', value: 'novedades' },
  ]}
  defaultOpen={[0]}
  defaultActive="instalacion"
  onSelect={(value, item) => go(value)}
/>
```

Renderiza un `<nav>`. Las props visuales y los tiempos se actualizan sin reconstruir el menú. Con `items` nuevos, conserva lo abierto y lo activo. `instanceRef` da acceso al motor.

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `items` | `items` (JSON) | — | Secciones: `{ label, children }` o una hoja `{ label, value }`. Hijos: `{ value, label, icon, href, disabled }`. |
| `defaultOpen` | `default-open` | `0` | Índice o lista de secciones abiertas; `-1` ninguna. Se abre también la sección del activo. |
| `defaultActive` | `default-active` | `''` | Valor activo. Vacío elige el primer hijo de la primera sección abierta. |
| `onSelect(value, item)` | — | — | Al elegir un hijo o una hoja. |
| `onToggle(index, open)` | — | — | Al plegar o desplegar. |
| `color` | `color` | tema (`--mk-text`) | Tinta: cabeceras; el texto en reposo y el tinte son mezclas de ella. |
| `accentColor` | `accent-color` | tema (`--mk-accent`) | Línea, etiqueta y marca activas. |
| `lineColor` | `line-color` | tinta al 22 % sobre el fondo | Raíl, troncos y ramas (sólido). |
| `width` | `width` | `'100%'` | Ancho: número en px o cualquier longitud CSS (`'auto'`, `'18rem'`, `'fit-content'`). Por defecto llena su contenedor. |
| `minWidth` | `min-width` | `0` | Ancho mínimo (px o longitud CSS). |
| `maxWidth` | `max-width` | `'100%'` | Ancho máximo (px o longitud CSS). |
| `rowHeight` | `row-height` | `36` | Alto de fila en px con ratón. En pantallas táctiles (`pointer: coarse`) es al menos 44 px. |
| `indent` | `indent` | `40` | Inicio del contenido de los hijos, en px desde el texto de la cabecera. |
| `trunk` | `trunk` | `14` | x del tronco, en px desde el texto de la cabecera. |
| `radius` | `radius` | `10` | Radio de la curva de cada rama. |
| `lineWidth` | `line-width` | `1.5` | Grosor de las líneas en px. |
| `fontSize` | `font-size` | `14` | Texto en px; las cabeceras van 1 px más grandes. |
| `drawDuration` | `draw-duration` | `400` | ms del viaje de la línea. |
| `foldDuration` | `fold-duration` | `300` | ms del plegado. |
| `label` | `label` | `'Navegación'` | Nombre accesible. |
| `emptyText` | `empty-text` | `'Sin secciones'` | Texto sin secciones. |

Los nombres que no caben se cortan con `…` y la fila recibe `title` con el nombre entero (se recalcula al cambiar el tamaño). Para recuperar el ancho de antes de la 0.20.2, usa `width: 'fit-content'` y `maxWidth: 240`.

`icon` admite un nombre de Material Symbols (necesita `css/fonts.css`) o un `<svg>` en línea.

## API

- `select(value, notify = false)` activa un valor y abre su sección.
- `toggle(index, open?, notify = false)` pliega o despliega.
- `update(options)` cambia colores, geometría y tiempos sin reconstruir. Una clave en `undefined` vuelve al tema.
- `active` es el valor activo y `open` los índices abiertos.
- `destroy()` lo deshace todo.

## Eventos

`mk:select` con `{ value, item }` y `mk:toggle` con `{ index, open }`. Burbujean desde la raíz.

## Variables CSS

| Variable | Qué controla |
|---|---|
| `--mk-branch-nav-color` | Tinta (`--mk-text`). |
| `--mk-branch-nav-accent` | Acento (`--mk-accent`). |
| `--mk-branch-nav-line` | Líneas. |
| `--mk-branch-nav-width` | Ancho (100 %: llena su contenedor). |
| `--mk-branch-nav-min-width` | Ancho mínimo (0). |
| `--mk-branch-nav-max-width` | Ancho máximo (100 %). |
| `--mk-branch-nav-row` | Alto de fila con ratón (36 px). |
| `--mk-branch-nav-row-touch` | Alto de fila táctil (`max(44px, --mk-branch-nav-row)`). |
| `--mk-branch-nav-indent` | Sangría de los hijos (40 px). |
| `--mk-branch-nav-trunk` | x del tronco (14 px). |
| `--mk-branch-nav-radius` | Curva de las ramas (10 px). |
| `--mk-branch-nav-line-width` | Grosor (1.5 px). |
| `--mk-branch-nav-font-size` | Texto (14 px). |
| `--mk-branch-nav-gutter` | Distancia del raíl al texto de la cabecera (12 px). |
| `--mk-branch-nav-gap` | Separación entre secciones (6 px). |

El motor redibuja las líneas cuando estas variables cambian en la raíz. Si cambian en un ancestro, solo lo nota cuando eso altera el tamaño de la raíz; en ese caso, usa `update()` o escríbelas en la raíz. Los colores son solo CSS y no necesitan redibujar.

## Accesibilidad

- **Semántica:** `<nav>` (o `role="navigation"`) con nombre, y listas reales. Los hijos son enlaces con `href` o botones.
- **Cabeceras:** las plegables son botones con `aria-expanded` y `aria-controls`.
- **Activo:** `aria-current="page"` en enlaces y `aria-current="true"` en botones.
- **Teclado:** `↑` `↓` recorren las filas visibles, `Inicio` y `Fin` van a los extremos, `←` pliega o sube a la cabecera, `→` despliega o entra, `Enter` y `Espacio` seleccionan. Todas las filas siguen en el orden de `Tab`.
- **Foco:** si plegas una sección con el foco dentro, pasa a su cabecera. Lo plegado queda inerte y sale del orden de `Tab`.
- **Tacto:** filas de 44 px como mínimo con `pointer: coarse` y `touch-action: manipulation`. Las líneas se miden sobre la fila real, así que siguen al alto táctil.
- **Movimiento reducido:** sin viajes, rebotes ni blur. Todo cambia al instante y funciona igual.

`destroy()` mata las animaciones, quita eventos y observadores, borra lo que dibujó y devuelve la lista original.
