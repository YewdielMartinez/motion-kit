# glow-card

Tarjeta con una luz radial que sigue al puntero: un brillo suave en el relleno y otro más intenso en el borde. Creada sobre un contenedor, funciona en grupo: el puntero enciende también el borde de las tarjetas cercanas, según su proximidad.

Origen: efecto propio sobre los tokens del kit. El motor solo escribe variables CSS, una vez por fotograma (primero lee todas las medidas, después escribe), y el CSS funde las capas con `--mk-ease-flow` (relleno 0,5 s, borde 0,4 s). Las transiciones se pueden interrumpir y nunca bloquean la tarjeta.

## HTML / Astro

Un grupo de tarjetas del kit:

```html
<mk-glow-card class="grid" proximity="160">
  <a class="mk-glow-card" href="/precios">…</a>
  <a class="mk-glow-card" href="/guia">…</a>
  <button class="mk-glow-card" type="button">…</button>
</mk-glow-card>
<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-glow-card']);
</script>
```

Una sola tarjeta:

```html
<mk-glow-card class="mk-glow-card">…</mk-glow-card>
```

Si `<mk-glow-card>` contiene tarjetas, es un grupo y no se dibuja como tarjeta; si no las contiene, es la tarjeta.

También con `autoInit()`, en cualquier contenedor o tarjeta:

```html
<div class="grid" data-mk="glow-card" data-mk-proximity="160">
  <a class="mk-glow-card" href="/precios">…</a>
</div>
```

## Tarjetas que ya existen

Para dar luz a tarjetas con estilos propios dentro de una rejilla, crea el motor sobre el contenedor e indica cuáles son con `selector`. No hace falta tocar su HTML ni su CSS, y `.mk-glow-card` no se aplica, así que conservan su aspecto:

```ts
const glow = createGlowCard(document.querySelector('.bento'), { selector: '.door' });
```

Las capas se colocan dentro del borde, de modo que `overflow: hidden` en la tarjeta no las recorta. Usan `::before` y `::after`: si la tarjeta ya ocupa esos pseudoelementos, envuelve su contenido en otro elemento. Si el motor encuentra una tarjeta con `position: static`, le pone `position: relative`, y añade `isolation: isolate` si no lo tiene. Ambos cambios se deshacen en `destroy()`.

## React

```tsx
<GlowCard group className="grid" proximity={160}>
  <GlowCard as="a" href="/precios">…</GlowCard>
  <GlowCard as="button" onClick={abrir}>…</GlowCard>
  <GlowCard>…</GlowCard>
</GlowCard>
```

Un `<GlowCard>` dentro de un grupo deja la luz al motor del grupo. Sin `group` es una tarjeta independiente. `unstyled` deja solo la luz, y `selector` admite tarjetas que no se renderizan con `<GlowCard>`.

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `glowColor` | `glow-color` | La tinta del tema | Color de la luz (`--mk-glow-color`). |
| `size` | `size` | `320` | Radio de la luz en px (`--mk-glow-size`). |
| `intensity` | `intensity` | `1` | Fuerza de las dos luces, de 0 a 1 (`--mk-glow-intensity`). |
| `borderWidth` | `border-width` | `1.5` | Grosor del borde iluminado en px (`--mk-glow-border-width`). |
| `radius` | `radius` | `24` | Radio de la tarjeta en px (`--mk-glow-radius`). |
| `proximity` | `proximity` | `160` | Distancia en px a la que el borde de una tarjeta empieza a iluminarse. |
| `fill` | `fill` | `true` | Luz dentro de la tarjeta; con `false` solo se ilumina el borde. |
| `selector` | `selector` | `.mk-glow-card, [data-mk-glow-card]` | Qué elementos son tarjetas dentro del grupo. |

En React, además: `as`, `group`, `unstyled`, `background` (`--mk-glow-bg`), `lineColor` (`--mk-glow-line`) y los atributos del elemento (`href`, `type`, `disabled`…). Los colores y tamaños son variables CSS y cambiarlos no reinicia el motor.

## API

`refresh()` vuelve a buscar las tarjetas (un `MutationObserver` ya lo hace cuando se añaden o se quitan). `cards` las devuelve. `destroy()` lo deshace todo.

## Variables CSS

Se pueden fijar en la tarjeta, en el grupo o en cualquier ancestro.

| Variable | Qué controla |
|---|---|
| `--mk-glow-color` | Color de la luz. Por defecto `--mk-text` en temas oscuros y el acento mezclado con el texto en claros. |
| `--mk-glow-size` | Radio de la luz (320 px). El borde usa el 75 %. |
| `--mk-glow-intensity` | Fuerza de las luces (1). |
| `--mk-glow-fill` | `0` apaga la luz del relleno (1). |
| `--mk-glow-border-width` | Grosor del borde iluminado (1,5 px). |
| `--mk-glow-inset` | Desplazamiento de las capas. Vale 0 en tarjetas propias; `.mk-glow-card` usa −1 px para cubrir su filo. |
| `--mk-glow-radius` | Radio de `.mk-glow-card` (24 px). |
| `--mk-glow-bg` | Superficie de `.mk-glow-card` (`--mk-surface-1`). |
| `--mk-glow-line` | Filo de `.mk-glow-card` (`--mk-outline-soft`). |
| `--mk-glow-line-width` | Grosor del filo de `.mk-glow-card` (1 px). |

El motor escribe en cada tarjeta `--mk-glow-x` y `--mk-glow-y` (posición del puntero en px, también fuera de la tarjeta), `--mk-glow-on` (relleno, 0 o 1) y `--mk-glow-edge` (borde, de 0 a 1).

## Accesibilidad

La luz es decorativa: la tarjeta conserva su semántica de `<a>`, `<button>` o `<article>`. Con el foco de teclado el borde se ilumina entero y el relleno brilla desde el centro, también cuando el foco está en un control dentro de la tarjeta. `.mk-glow-card` añade además el anillo de foco del kit. Con `disabled` o `aria-disabled="true"` no hay luz.

En tacto, la luz sigue al dedo mientras está apoyado y se apaga al levantarlo o cuando el navegador toma el gesto para desplazarse.

Con movimiento reducido la luz aparece y desaparece sin fundido, y las tarjetas no se presionan: sigue al puntero porque responde a un gesto, no se anima sola. Con colores forzados las capas se ocultan. `destroy()` cancela el fotograma pendiente, quita listeners y observer, y devuelve el marcado original.
