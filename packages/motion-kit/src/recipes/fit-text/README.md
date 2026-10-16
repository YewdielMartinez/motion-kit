# fit-text

Ajusta el tamaño de una línea de texto para que ocupe exactamente el ancho de contenido de su padre; se reajusta al cambiar el ancho.

Origen: portfolio — "Portfolio" y "Contacto" a ancho completo.

## Vanilla / Astro

```html
<h1><span data-mk="fit-text">Portfolio</span></h1>
```

Con `autoInit()` (de `@yewdielmartinez/motion-kit/auto`) las opciones van como `data-mk-<opción>` en kebab-case. Sin `autoInit`: `createFitText(el, opciones)`.

## React

```tsx
const ref = useRef<HTMLSpanElement>(null);
const fit = useFitText(ref);
// tras cambiar el texto: fit.current?.refit()
```

## Opciones

| Opción | Por defecto | Qué hace |
|---|---|---|
| `safety` | `.995` | Fracción del ancho disponible (margen para el ojo de las letras) |

## Controles

`refit()`, `destroy()`

## CSS

El elemento es `inline-block` y `nowrap`. Con `autoInit`, espera a las fuentes web antes de medir.

Con `prefers-reduced-motion: reduce` la receta deja el contenido en su estado final, sin animar.
