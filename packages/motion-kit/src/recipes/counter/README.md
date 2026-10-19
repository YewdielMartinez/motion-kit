# counter

Un número cuenta hasta su valor con la curva `numberSoft` (0.6 s), partiendo del valor que muestra.

Origen: Stepbro — animated number (`numeric-counter` en el kit: 0.6 s, 0.7 s en precios, `M0,0 C0.25,0.1 0.25,1 1,1`).

## Vanilla / Astro

```html
<span data-mk="counter" data-mk-to="1280" data-mk-prefix="$">0</span>
```

Sin `autoInit`: `createCounter(el, opciones)`.

## React

```tsx
const ref = useRef<HTMLSpanElement>(null);
const counter = useCounter(ref, { to: total, trigger: 'load' });
// después: counter.current?.set(nuevoTotal)
```

Para un número que cambia con el estado, `<AnimatedNumber value={total} />` es más cómodo.

## Opciones

| Opción | Por defecto | Qué hace |
|---|---|---|
| `to` | número del texto | Valor final |
| `from` | `0` | Valor inicial |
| `duration` | `.6` | Segundos |
| `decimals` | `0` | Decimales mostrados |
| `locale` | del navegador | Agrupación y separador decimal (`Intl`) |
| `prefix`, `suffix` | `''` | Texto antes y después |
| `trigger` | `'scroll'` | `'scroll'`, `'load'` o `'manual'` |
| `start` | `'top 90%'` | Inicio del ScrollTrigger |

## Controles

`play()`, `set(valor)`, `destroy()` (devuelve el texto original)

Con movimiento reducido muestra el valor final directamente.
