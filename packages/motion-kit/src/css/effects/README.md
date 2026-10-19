# effects

Efectos sueltos para cualquier elemento: las utilidades de animación de la hoja común de Stepbro y, de Dousan Miao, el blur progresivo, la flotación y el confeti de éxito, más un grano de película en CSS. Se usan con clases; dos funciones (`animate`, `leave`) las reproducen desde código.

| Pieza | Qué hace | Origen |
|---|---|---|
| `.mk-anim-*` | Salidas, colapso, resaltado, sacudidas, aparición, barrido, entrada de progreso | Stepbro (hoja común): `item-out*`, `today-appt-item-out`, `animation-highlight-2`, `shake`, `asyncstate-fade`, `entry-animation-1`, `progress-indicator-in`; Dousan: `shake` fuerte |
| `.mk-loading`, `.mk-loading--soft`, `.mk-shimmer` | Barridos de carga y brillo al pasar | Stepbro `animation-loading-1/2`, `hover-magic-1` |
| `.mk-text-gradient`, `.mk-text-rainbow` | Texto con degradado en movimiento | Stepbro `text-gradient-pretty-animated`, `text-gradient-rainbow-animated` |
| `.mk-frost` | Blur que crece hacia un borde | Dousan `bottom-gradient-blur` |
| `.mk-float`, `.mk-float-group` | Vaivén lento de etiquetas | Dousan, etiquetas de cristal flotantes |
| `.mk-grain` | Grano de película | Aproximación en CSS del ruido de Siena (allí es un shader) |
| `.mk-success` + `confetti()` | Marca de éxito y confeti | Dousan, éxito del formulario |
| `.mk-fade-x`, `.mk-fade-x-soft`, `.mk-fade-y` | Bordes que se desvanecen con máscara | Siena |

Stepbro declara también `card-enter`, `animation-general-in`, `animation-general-in-2` y `search-result-item-in`, pero ninguna regla ni script los usa y no tienen duración: no se portan.

## Animaciones (`.mk-anim-*`)

| Nombre | Movimiento | Tiempo |
|---|---|---|
| `out` | Sube 20 px, blur 16, se apaga | 0.5 s `ease` |
| `out-left` | 64 px a la izquierda, blur 16, se apaga | 0.5 s `ease` |
| `out-bottom` | Baja 24 px, blur 16, se apaga | 0.5 s `ease` |
| `collapse` | Se pliega (altura, padding y margen) mientras se desenfoca | 0.25 s |
| `highlight` | Anillo interior de 4 px en `primary-container` que aparece y se va | 1 s |
| `shake` | ±4 px | 0.5 s `cubic-bezier(.6,.6,.12,1.26)` |
| `shake-strong` | ±10 px (Dousan, proyecto no compartible) | 0.4 s `ease-in-out` |
| `fade` | Aparece | 0.3 s `ease` |
| `wipe` | Un velo del color de la superficie se retira hacia la derecha | 0.7 s `cubic-bezier(.38,.49,0,1)` |
| `progress-in` | Aparece con una curva que espera y luego llega | 1 s `cubic-bezier(.75,0,.41,-.06)` |

```html
<li class="mk-anim-fade">Nueva tarea</li>
```

```js
import { animate, leave } from '@yewdiel21/motion-kit';

await animate(field, 'shake');            // se puede repetir: vuelve a empezar
await animate(card, 'highlight');
await leave(row, 'out-left');             // anima y quita la fila
await leave(row, 'collapse');             // se pliega y la quita
await leave(row, 'out', { remove: false }); // anima y la deja con hidden
```

- `animate(el, nombre, { signal })` → promesa que se cumple cuando termina la animación (o la corta `signal`). Quita la clase al terminar, salvo en las salidas, que dejan el estado final. Si el elemento no anima (por ejemplo, está oculto), se cumple de todos modos tras la duración.
- `leave(el, salida, { remove })` → anima `out`, `out-left`, `out-bottom` o `collapse` y quita el elemento (o le pone `hidden`). Si el foco estaba dentro, lo suelta.
- `collapse` parte de la altura actual (`animate` la escribe en `--mk-collapse-from`; en CSS puro vale 94 px).
- En React, cuando la lista la pinta tu estado: `await leave(fila, 'out', { remove: false })` y después quítala del estado.

## Carga y brillo

```html
<div class="mk-card mk-loading">…</div>
<div class="mk-card mk-loading mk-loading--soft">…</div>
<button class="mk-button mk-shimmer">Pro</button>
```

`.mk-loading` desactiva el puntero mientras barre (1 s); `--soft` barre con el color de fondo (`--mk-loading-color` para otras superficies). `.mk-shimmer` barre cada 2 s.

## Texto con degradado

```html
<h1><span class="mk-text-gradient">Tu asistente</span></h1>
<span class="mk-text-rainbow">Nuevo</span>
```

`mk-text-gradient` usa los colores del tema (primary, secondary, tertiary y sus contenedores) en 8 s; `mk-text-rainbow`, siete colores con variante clara y oscura, en 6 s.

## Frost

```html
<div style="position: relative; overflow: auto">
  …contenido que pasa por debajo…
  <div class="mk-frost" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
</div>
```

Cinco capas con `backdrop-filter` de 1, 1, 1.5, 2 y 2.5 px, cada una con una máscara que empieza más abajo (0, 25, 45, 65 y 80 %): el desenfoque crece hacia el borde. `.mk-frost--top` lo pone arriba; `.mk-frost--fixed`, fijo a la ventana como en Dousan. Variables: `--mk-frost-height` (60px), `--mk-frost-strength` (multiplica los blurs).

Dentro de un contenedor que hace scroll, para que se quede en el borde visible: `.mk-frost { position: sticky; bottom: 0; margin-top: calc(var(--mk-frost-height, 60px) * -1) }` como último hijo.

React: `<Frost position="bottom" fixed={false} height={60} strength={1} />`.

## Flotación

```html
<div class="mk-float-group">
  <span class="mk-chip mk-glass">Shipped</span>
  <span class="mk-chip mk-glass">Design</span>
</div>
<span class="mk-float" style="--mk-float-y: 6px">Suelto</span>
```

Cada hijo de `.mk-float-group` sigue uno de los cinco recorridos de Dousan (±3.5–5 px en 5–6.2 s). Al pasar crece a 1.05 y al presionar baja a .98 con el resorte de Dousan. Variables: `--mk-float-y`, `--mk-float-duration`.

## Grano

```html
<section class="hero mk-grain">…</section>
```

Una capa de ruido en `overlay` con opacidad `--mk-grain` (.07) que salta entre 8 posiciones en 0.8 s. Si el elemento no está posicionado, pasa a `position: relative`.

## Éxito y confeti

```html
<span class="mk-success" hidden><span class="mk-icon">check</span></span>
```

```js
import { confetti } from '@yewdiel21/motion-kit';
mark.hidden = false;
const shot = confetti(button); // { stop(), finished }
```

`.mk-success` crece de 0 y se endereza (−45°) con el resorte 260/18 de Dousan tras 0.15 s. `confetti(origen, { count, colors, container })`: 45 papelitos salen del centro del origen (2–8 px por frame, un poco hacia arriba), caen con gravedad .15, frenan .98, giran y se apagan (.015–.03 por frame). Sin `colors`, usa los del tema. El canvas no recibe puntero, está oculto a lectores de pantalla y se retira solo.

## Bordes que se desvanecen

```html
<div class="mk-fade-x">…una banda o un carrusel…</div>
```

`.mk-fade-x` (transparente → negro al 20 % y desde el 80 %), `.mk-fade-x-soft` (15 / 30 / 70 / 85 %), `.mk-fade-y` (vertical). Son máscaras: el contenido se desvanece sobre cualquier fondo.

## Variables CSS

`--mk-wipe-color`, `--mk-loading-color`, `--mk-collapse-from`, `--mk-frost-height`, `--mk-frost-strength`, `--mk-float-y`, `--mk-float-duration`, `--mk-grain`. Resortes: `--mk-ease-press` / `--mk-dur-press` (400/10), `--mk-ease-success` / `--mk-dur-success` (260/18).

## Accesibilidad y movimiento reducido

El frost, el grano y el canvas del confeti son decorativos (`aria-hidden`, sin puntero). Con `prefers-reduced-motion: reduce` se paran la flotación, el grano, los degradados y los barridos; las salidas saltan a su estado final; `animate` y `leave` terminan al instante y `confetti` no dibuja.
