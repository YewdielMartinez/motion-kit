# words

Cada palabra (o letra) crece desde la base con rebote: `scaleY 0 → 1`, 100 ms entre palabras (60 ms entre letras).

Origen: spencergabor.com — titulares del Hero.

## Vanilla / Astro

```html
<h2 data-mk="words">Selected <span class="muted">work.</span></h2>
<span data-mk="fit-text words" data-mk-by="chars" data-mk-trigger="load">Portfolio</span>
```

Con `autoInit()` (de `@yewdielmartinez/motion-kit/auto`) las opciones van como `data-mk-<opción>` en kebab-case. Sin `autoInit`: `createWords(el, opciones)`.

## React

```tsx
const ref = useRef<HTMLHeadingElement>(null);
const words = useWords(ref, { trigger: 'scroll' });
// cambio de idioma: words.current?.replace(() => (ref.current!.textContent = t('title')))
```

## Opciones

| Opción | Por defecto | Qué hace |
|---|---|---|
| `by` | `'words'` | 'words' o 'chars' |
| `trigger` | `'scroll'` | 'scroll' (al entrar en pantalla), 'load' o 'manual' |
| `start` | `'top 88%'` | Inicio del ScrollTrigger |
| `duration` | `.8` | Segundos |
| `stagger` | `.1 / .06` | Entre palabras / letras |
| `delay` | `0` | Segundos (0.2 por defecto con `load`) |

## Controles

`reveal(delay?)`, `replace(mutate)`, `destroy()`

## CSS

Los titulares (`h1`–`h6`) reciben `aria-label` y las piezas `aria-hidden`; otros elementos se leen tal cual. Si el elemento no está renderizado al crear (dentro de un `<dialog>` cerrado), se divide al llamar `reveal()`.

Con `prefers-reduced-motion: reduce` la receta deja el contenido en su estado final, sin animar.
