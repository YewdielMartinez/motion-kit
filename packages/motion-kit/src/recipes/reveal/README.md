# reveal

Un velo del color de la superficie la cubre y se abre como una onda desde un punto; luego se desvanece. El sobrepaso de 2 hace que la apertura pase la esquina más lejana a mitad de camino, y el final queda suave.

Origen: Stepbro — reveal (`reveal-wipe` en el kit; usado en la navegación, el calendario y la hora). Velocidades `fast` 0.5/0.25 s, `normal` 0.7/0.35, `slow` 1.05/0.5, `slower` 1.6/0.75 (recorrido/fundido), `power2.out` y fundido `power1.out`.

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
