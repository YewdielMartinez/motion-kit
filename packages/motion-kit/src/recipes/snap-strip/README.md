# snap-strip

Una tira horizontal de tarjetas con scroll-snap nativo que pasa a la siguiente cada 5 s mientras se ve (empieza medio segundo después de aparecer), espera 2 s después de un toque, arrastre o rueda antes de seguir y vuelve de la última a la primera.

Origen: iyo.ai, tarjetas de producto en móvil (`product-card-mobile`, `CM`): cadencia 5000 ms, espera 2000 ms, `data-delay="500"`, tarjetas de 68vw. iyo usa el slider físico Smooothy con bucle clonado; aquí desliza el navegador con su propio snap.

## HTML / Astro

```html
<div data-mk="snap-strip" data-mk-delay="500" class="mk-snap-strip" aria-label="Productos">
  <article class="card">…</article>
  <article class="card">…</article>
  <article class="card">…</article>
</div>
```

## React

```tsx
const ref = useRef<HTMLDivElement>(null);
const strip = useSnapStrip(ref, { interval: 5000 });
<button onClick={() => strip.current?.next()}>Siguiente</button>;
```

## API

`createSnapStrip(root, { autoplay, interval, resume, delay })` → `{ next(), previous(), index, destroy }`. Variables: `--mk-snap-strip-item` (68vw), `--mk-snap-strip-gap`.

## Accesibilidad

Se para fuera de pantalla, con la pestaña oculta y mientras se toca. Con movimiento reducido no avanza sola y `next()` / `previous()` saltan sin animación. Si lo usas con autoplay en contenido importante, añade botones de anterior / siguiente.
