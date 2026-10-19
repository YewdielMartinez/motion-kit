# cursor

Dos cursores:

- **`chip`** (Dousan Miao, por defecto): el cursor del sistema se queda. Sobre un elemento con `data-mk-cursor="Texto"` aparece un chip de cristal (`.mk-glass`) con el texto que sigue al puntero con un resorte (Motion 800/35) y entra desde `scale .8` (500/30). `data-mk-cursor-shape="circle"` lo convierte en un círculo de 96 px. Se queda a 10 px de los bordes de la ventana. El texto es del color acento sobre fondos claros y blanco sobre oscuros (luminancia `(299R + 587G + 114B) / 1000 > 180`, como Dousan).
- **`dot`** (Siena Film Foundation): dentro de su zona un círculo sustituye al cursor y lo sigue (20 % de la distancia por frame) con una palabra (`text` o el `data-mk-cursor` de lo que hay debajo). Al presionar encoge a .7, la palabra cae y entran dos flechas (0.2–0.5 s, `easeOutQuint`). `data-mk-cursor-hide` lo oculta sobre enlaces o botones.

Los dos se apagan en pantallas táctiles y con movimiento reducido.

Origen: dousanmiao.com (cursor `kd`), siena.film (`[data-cursor]`, lerp .2).

## HTML / Astro

```html
<!-- chip: una vez por página -->
<mk-cursor></mk-cursor>
<a href="/p/1" data-mk-cursor="View project" data-mk-cursor-shape="circle">…</a>
<button data-mk-cursor="Copiar" data-mk-cursor-icon="content_copy">…</button>

<!-- dot: dentro de su zona -->
<section class="reel">
  <mk-cursor variant="dot" text="Scroll" arrows="y"></mk-cursor>
  <a href="/films/savoy" data-mk-cursor-hide>Savoy</a>
</section>
```

Sin custom element: `createCursor(capa, { variant, zone, text, arrows })` sobre un `div` vacío.

## React

```tsx
<Cursor />                                   // en el layout
<section><Cursor variant="dot" text="Drag" arrows="x" /></section>
```

## API

`createCursor(host, opciones)` → `{ visible, label, position, tone, update(), destroy }`.

| Opción | Por defecto | |
|---|---|---|
| `variant` | `'chip'` | `'dot'` |
| `zone` | chip: el documento; dot: el padre | dónde funciona |
| `text` | — | dot: la palabra por defecto |
| `arrows` | `'y'` | dot: `'x'`, `'none'` |

## Variables CSS

`--mk-cursor-light-ink` (texto del chip sobre claro; por defecto `primary`), `--mk-cursor-circle` (96px), `--mk-cursor-size` (88px), `--mk-cursor-fill`, `--mk-cursor-ink`.

## Accesibilidad

La capa es decorativa (`aria-hidden`, sin puntero); el texto del chip repite lo que el enlace ya dice, así que el enlace necesita su propio nombre accesible. El `dot` oculta el cursor del sistema solo en su zona.
