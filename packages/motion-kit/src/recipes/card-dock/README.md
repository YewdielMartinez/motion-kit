# card-dock

Un dock de tarjetas de cristal apiladas: las que están detrás de la del frente bajan 90 % / 180 % / 270 % (360 % la quinta) y encogen a .93 / .87 / .8 (.73). Al pasar el puntero o enfocar se despliegan hacia arriba (0.8 s `cubic-bezier(.48,.01,0,1.08)`, con un pequeño rebote), la tarjeta bajo el puntero crece de 4rem a 4.5rem (0.6 s) y su nombre sale hacia la izquierda; al salir se apilan de nuevo (0.64 s). Al cargar se ven desplegadas 1.6 s y luego se apilan y aparece el CTA.

Origen: iyo.ai, dock fijo de productos de la home (`product-cards`, `PM`): cristal `blur(19px)` sobre `#38383899` (`#555555b0` al pasar), borde `#8a8a8a1a`, radio .9rem, nombres a .7rem con tracking .07em. El movimiento es CSS; la receta añade la presentación de carga, el primer toque en tabletas táctiles (768–1024 px sin hover: abre en vez de navegar), Escape y clic fuera.

## HTML / Astro

```html
<div data-mk="card-dock" class="mk-card-dock mk-card-dock--fixed" role="list" aria-label="Productos">
  <div class="mk-card-dock__item" role="listitem">
    <a class="mk-card-dock__card" href="/producto-a" aria-label="Producto A"><img src="/a.avif" alt="" /></a>
    <span class="mk-card-dock__title" aria-hidden="true">Producto A</span>
  </div>
  <!-- … hasta cinco; la última es la del frente -->
  <span class="mk-card-dock__cta" aria-hidden="true">Shop now</span>
</div>
```

`mk-card-dock--fixed` lo fija abajo a la derecha (3rem / 2rem); sin ella queda en el flujo, creciendo hacia arriba desde su sitio.

## React

```tsx
const ref = useRef<HTMLDivElement>(null);
const dock = useCardDock(ref, { intro: 1600 });
// dock.current?.expand() / collapse()
```

## API

`createCardDock(root, { intro })` → `{ expand(), collapse(), expanded, destroy }`. `intro`: milisegundos desplegado al cargar (0 lo omite). Estados en la raíz: `data-mk-spread`, `data-mk-settled`, `data-mk-expanded`. Variables: `--mk-card-dock-size(-hover)`, `--mk-card-dock-surface(-hover)`, `--mk-card-dock-border`, `--mk-card-dock-fg`, `--mk-card-dock-height`, `--mk-ease-dock`, `--mk-ease-dock-size`, `--mk-ease-dock-fade`.

## Accesibilidad

El foco despliega la pila y muestra los nombres, así que el teclado ve lo mismo que el puntero; pon el nombre accesible en el enlace (`aria-label`) y deja el título visible `aria-hidden`. Con movimiento reducido la pila queda desplegada con sus nombres y sin transiciones.
