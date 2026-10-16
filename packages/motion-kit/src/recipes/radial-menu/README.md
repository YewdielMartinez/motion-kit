# radial-menu

Un botón redondo cuyas opciones salen en arco con rebote; cerrado, las opciones quedan `inert`. Cierra con Escape y al pulsar fuera.

Origen: spencergabor.com — selector de color.

## Vanilla / Astro

```html
<div data-mk="radial-menu" class="settings">
  <button data-mk-item aria-label="Modo oscuro">☾</button>
  <button data-mk-item aria-label="Idioma">ES</button>
  <button data-mk-toggle aria-label="Ajustes">◐</button>
</div>
```

Con `autoInit()` (de `@yewdielmartinez/motion-kit/auto`) las opciones van como `data-mk-<opción>` en kebab-case. Sin `autoInit`: `createRadialMenu(el, opciones)`.

## React

```tsx
const ref = useRef<HTMLDivElement>(null);
const menu = useRadialMenu(ref, { onToggle: setOpen });
```

## Opciones

| Opción | Por defecto | Qué hace |
|---|---|---|
| `radius` | `'3.6rem'` | Distancia de las opciones |
| `startAngle` | `1.5708` | Ángulo de la primera opción (rad; π/2 = izquierda) |
| `spacing` | `.9` | Ángulo entre opciones (rad) |
| `closeOnOutside` | `true` | Cerrar al pulsar fuera |
| `onToggle(open)` | — | Callback |

## Controles

`open()`, `close()`, `toggle()`, `isOpen`, `destroy()`

## CSS

El toggle y las opciones son hijos directos del root (rejilla de una celda). Las posiciones salen de `--mk-i`, `--mk-radius`, `--mk-start` y `--mk-spacing`.

Con `prefers-reduced-motion: reduce` la receta deja el contenido en su estado final, sin animar.
