# fill-text

Un texto cuyas letras empiezan al 20 % y se rellenan una tras otra ligadas al scroll: desde que el borde superior del texto llega al 90 % de la pantalla hasta que su centro llega al 40 % (cada letra 0.5 s de una línea de tiempo lineal, 0.1 s entre letras).

Origen: iyo.ai, módulo `fill-text` (`GM`): SplitText `words, chars`, `autoAlpha .2 → 1`, `stagger .1`, `ease: linear`, ScrollTrigger con `scrub` de `top 90%` a `center 40%`. Aquí sigue al scroll con `trackScroll` y lee el texto completo a los lectores de pantalla (iyo usaba `aria: none`).

## HTML / Astro

```html
<p data-mk="fill-text" class="statement">Diseñamos objetos que escuchan.</p>
<h2 data-mk="fill-text" data-mk-start="top 80%" data-mk-end="center center">…</h2>
```

## React

```tsx
const ref = useRef<HTMLParagraphElement>(null);
useFillText(ref);
```

## API

`createFillText(el, { from, start, end, scroll })` → `{ seek(p), progress, destroy }`. Clases: `.mk-fill-word`, `.mk-fill-char`.

## Accesibilidad

El texto entero queda en `aria-label` y las letras ocultas a los lectores. No es una entrada (no esconde el texto, lo atenúa), así que solo lo detiene el movimiento reducido: el texto queda entero y sin partir.
