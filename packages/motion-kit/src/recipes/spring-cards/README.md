# spring-cards

Tarjetas en abanico: entran escalando con rebote, cada una tiene un resorte que arranca desplazado al azar y vuelve a su sitio, y el cursor las empuja al pasar cerca.

Origen: spencergabor.com — portada (Hero.vue, `useSpring`).

## Vanilla / Astro

```html
<div data-mk="spring-cards" class="cards">
  <div data-mk-card><div class="mk-card__shadow"></div><img src="a.jpg" alt=""></div>
  <div data-mk-card><div class="mk-card__shadow"></div><img src="b.jpg" alt=""></div>
</div>
```

Con `autoInit()` (de `@yewdielmartinez/motion-kit/auto`) las opciones van como `data-mk-<opción>` en kebab-case. Sin `autoInit`: `createSpringCards(el, opciones)`.

## React

```tsx
const ref = useRef<HTMLDivElement>(null);
useSpringCards(ref);
return <div ref={ref} data-mk="spring-cards">{/* data-mk-card … */}</div>;
```

## Opciones

| Opción | Por defecto | Qué hace |
|---|---|---|
| `selector` | `'[data-mk-card]'` | Tarjetas dentro del root |
| `initialOffset` | `100` | Desplazamiento inicial aleatorio, ±px |
| `releaseAfter` | `100` | ms hasta soltar los resortes |
| `push` | `.4` | Fuerza del empuje del cursor |
| `falloff` | `6` | Exponente de caída con la distancia: (1 − d)^falloff |
| `damping` | `.9` | Amortiguación por frame del empuje |
| `stiffness / friction` | `.05 / .8` | Resorte |
| `entrance` | `true` | Entrada escalando |
| `stagger / delay` | `.08 / .4` | Segundos |

## Controles

`destroy()`

## CSS

Cada hijo de `[data-mk-card]` se traslada con `--mk-x/--mk-y` y rota `--mk-tilt − --mk-velocity·.25deg`. Las inclinaciones por defecto (2°, −3°, 6°, −2°) y el desfase vertical (`--mk-ty`) se cambian con esas variables.

Con `prefers-reduced-motion: reduce` la receta deja el contenido en su estado final, sin animar.
