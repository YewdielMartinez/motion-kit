# parallax

La foto se mueve dentro de su marco mientras cruza la pantalla: escala 1.2 (1.3 con `amount` distinto de 1 en escritorio), recorrido de −10 % a +10 % de su altura × `amount`. Sigue al scroll sin retraso adicional; `lerp: .1` permite suavizado opcional. Arriba de la página comienza en `top top`.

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
