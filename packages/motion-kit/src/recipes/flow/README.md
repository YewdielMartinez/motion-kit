# flow

Los hijos del contenedor caen desde 20 px arriba, desenfocados 16 px, en 0.5 s y con 50 ms entre ellos.

Origen: Stepbro — flowIn (apps Tasks y Money).

## Vanilla / Astro

```html
<div data-mk="flow">
  <p>Primer párrafo</p>
  <p>Segundo párrafo</p>
</div>
```

Con `autoInit()` (de `@yewdielmartinez/motion-kit/auto`) las opciones van como `data-mk-<opción>` en kebab-case. Sin `autoInit`: `createFlow(el, opciones)`.

## React

```tsx
const ref = useRef<HTMLDivElement>(null);
useFlow(ref);
// o, sin contenedor: flowIn(elements, { stagger: .04 })
```

## Opciones

| Opción | Por defecto | Qué hace |
|---|---|---|
| `y` | `20` | px de caída |
| `blur` | `16` | px de desenfoque inicial |
| `duration` | `.5` | Segundos |
| `stagger` | `.05` | Segundos entre hijos |
| `delay` | `0` | Segundos |
| `trigger` | `'scroll'` | 'scroll', 'load' o 'manual' |
| `start` | `'top 88%'` | Inicio del ScrollTrigger |

## Controles

`play()`, `destroy()`; utilidad `flowIn(targets, options)`

## CSS

Curva `mk-flow` (`M0,0 C0.25,0.1 0.25,1 1,1`).

Con `prefers-reduced-motion: reduce` la receta deja el contenido en su estado final, sin animar.
