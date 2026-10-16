# pile

Un proyecto como pila de 2–3 capas giradas que escalan con rebote al entrar en pantalla y reaccionan al hover.

Origen: spencergabor.com — Overview / GridEntry.

## Vanilla / Astro

```html
<button class="mk-pile" data-mk="pile">
  <span class="mk-pile__stack">
    <!-- capas traseras primero; style generado con pileStyle(pileLayers(n, seed)[i]) -->
    <span class="mk-pile__layer" style="--mk-rot:-3.1;--mk-px:6.2;--mk-py:10">
      <span class="mk-pile__media"><span class="mk-pile__shadow"></span><span class="mk-pile__plate"></span></span>
    </span>
    <span class="mk-pile__layer">
      <span class="mk-pile__media"><span class="mk-pile__shadow"></span><img src="cover.jpg" alt=""></span>
    </span>
  </span>
  <span>Proyecto · 2026</span>
</button>
```

Con `autoInit()` (de `@yewdielmartinez/motion-kit/auto`) las opciones van como `data-mk-<opción>` en kebab-case. Sin `autoInit`: `createPile(el, opciones)`.

## React

```tsx
const ref = useRef<HTMLButtonElement>(null);
usePile(ref);
const layers = pileLayers(2, index); // determinista: igual en servidor y cliente
```

## Opciones

| Opción | Por defecto | Qué hace |
|---|---|---|
| `threshold` | `.25` | Fracción visible para disparar la entrada |

## Controles

`destroy()`; utilidades `pileLayers(count, seed)` y `pileStyle(layer)`

## CSS

La entrada (escala .7 → 1 y sombra) es CSS con `--mk-ease-elastic`, activada por `data-mk-inview`.

Con `prefers-reduced-motion: reduce` la receta deja el contenido en su estado final, sin animar.
