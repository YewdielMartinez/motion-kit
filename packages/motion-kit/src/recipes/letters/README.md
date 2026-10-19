# letters

Letras que juegan:

- **`scale`**: al pasar el ratón por la palabra cada letra crece (`scale 1.3`, sube 5 px) con un resorte con rebote (Motion 300/10), 30 ms después de la anterior; vuelve igual al salir.
- **`blink`**: cada letra pasa a un color pastel y vuelve (0.6 s, `ease-in-out`) con retardos desordenados (.1, .6, .2, 1, .4, 1.2, .15, .8, .3 s), dos veces. Arranca 0.6 s después de crearse y al pasar el ratón.

Origen: Dousan Miao, el titular de la portada («impactful»: `hero-letters-blink`, `hero-scale-letters`).

## HTML / Astro

```html
<h1>I design <span data-mk="letters" data-mk-effect="blink">impactful</span> products</h1>
<span data-mk="letters" data-mk-effect="scale">Dousan</span>
```

## React

```tsx
const ref = useRef<HTMLSpanElement>(null);
useLetters(ref, { effect: 'blink', colors: ['#FFD6FF', '#C8B6FF'] });
```

## API

`createLetters(el, { effect, colors, autoplay })` → `{ play(), destroy }`. `colors` por defecto: los pastel de Dousan (`#FFD6FF #E7C6FF #C8B6FF #B8C0FF #BBD0FF`).

## Accesibilidad

La palabra conserva su texto en `aria-label`. Con movimiento reducido no se parte ni se mueve.
