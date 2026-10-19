# details

Los `<details>` crecen hasta la altura de su contenido mientras este aparece, y se pliegan de vuelta (0.32 s, curva signature). Un `[data-mk-chevron]` dentro del `<summary>` gira 180° en 0.25 s.

Origen: Stepbro — PrettyDetails (`details` en el kit).

## Vanilla / Astro

```html
<section data-mk="details">
  <details>
    <summary>¿Qué incluye? <span data-mk-chevron class="mk-icon">expand_more</span></summary>
    <p>…</p>
  </details>
</section>
```

Un solo listener en el contenedor anima todos sus `<details>`. Los controles dentro del `<summary>` conservan su clic. `data-mk-motion="none"` en un `<details>` lo excluye. Sin `autoInit`: `createDetails(el)`; para todo el documento, `installDetailsMotion()`.

## React

```tsx
const ref = useRef<HTMLElement>(null);
useDetails(ref);
```

## Controles

`destroy()`

Con movimiento reducido se abren y cierran al instante.
