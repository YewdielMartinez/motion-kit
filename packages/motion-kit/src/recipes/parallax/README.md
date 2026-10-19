# parallax

La foto se mueve dentro de su marco mientras el marco cruza la pantalla: escalada a 1.2 (1.3 con `amount` distinto de 1, salvo en el móvil), viaja de −10 % a +10 % de su altura × `amount`. Sigue al scroll de la página sin retraso (Siena suavizaba la página entera con Lenis; con scroll nativo un suavizado propio deja la foto arrastrándose detrás del marco — `lerp: .1` si lo quieres). Una foto arriba del todo de la página cuenta desde `top top`, así que empieza en −10 %.

Origen: Siena Film Foundation, fotos de las páginas de película y About (`translateY(-10·a + p·20·a %) scale(1.2)`).

## HTML / Astro

```html
<figure data-mk="parallax" style="height: 70vh">
  <img src="foto.jpg" alt="…" style="width: 100%; height: 100%; object-fit: cover">
</figure>
<figure data-mk="parallax" data-mk-amount="2">…</figure>
```

El marco recorta (`overflow: clip`, lo pone el motor). El objetivo es `[data-mk-parallax-target]`, si no la primera `img`, `video` o `picture`, si no el primer hijo.

## React

```tsx
const ref = useRef<HTMLElement>(null);
useParallax(ref, { amount: 1 });
```

## API

`createParallax(root, { amount, lerp, scroll })` → `{ seek(p), destroy }`. Con `scroll: false` solo se mueve con `seek`.

## Accesibilidad

Con movimiento reducido la foto queda centrada y quieta.
