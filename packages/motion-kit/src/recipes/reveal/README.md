# reveal

Un velo del color de la superficie la cubre y se abre como una onda desde un punto; luego se desvanece. El sobrepaso de 2 hace que la apertura pase la esquina más lejana a mitad de camino, y el final queda suave.

## Vanilla / Astro

```html
<div data-mk="reveal" data-mk-trigger="load" data-mk-origin="#abrir-calendario">…</div>
```

Sin `autoInit`: `createReveal(el, opciones)`. Para un uso suelto: `revealFrom(el, { origin: boton, speed: 'slow' })`.

## React

```tsx
const ref = useRef<HTMLDivElement>(null);
const reveal = useReveal(ref);
// al abrir: reveal.current?.play(botonRef.current!)
```

## Opciones

| Opción | Por defecto | Qué hace |
|---|---|---|
| `speed` | `'normal'` | `'fast'`, `'normal'`, `'slow'`, `'slower'` |
| `origin` | — | Selector del elemento desde cuyo centro sale la onda. Sin él: último puntero o el centro |
| `delay` | `0` | Segundos |
| `trigger` | `'manual'` | `'load'` la reproduce al crearse |

## Controles

`play(origen?)`, `destroy()`

Con movimiento reducido no se reproduce.
