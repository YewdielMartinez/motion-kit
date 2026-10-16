# pop

Un elemento entra escalando de .7 a 1 con rebote.

Origen: spencergabor.com — imágenes de proyecto.

## Vanilla / Astro

```html
<img data-mk="pop" src="photo.jpg" alt="Retrato">
```

Con `autoInit()` (de `@yewdielmartinez/motion-kit/auto`) las opciones van como `data-mk-<opción>` en kebab-case. Sin `autoInit`: `createPop(el, opciones)`.

## React

```tsx
const ref = useRef<HTMLImageElement>(null);
usePop(ref, { scale: .8 });
```

## Opciones

| Opción | Por defecto | Qué hace |
|---|---|---|
| `scale` | `.7` | Escala inicial |
| `duration` | `1.1` | Segundos |
| `delay` | `0` | Segundos |
| `trigger` | `'scroll'` | 'scroll', 'load' o 'manual' |
| `start` | `'top 85%'` | Inicio del ScrollTrigger |

## Controles

`play()`, `destroy()`

Con `prefers-reduced-motion: reduce` la receta deja el contenido en su estado final, sin animar.
