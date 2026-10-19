# text-roll

Un título que gira como una tragaperras: cada letra es un carrete (la letra y una copia debajo) que da entre 9 y 15 vueltas al azar; todas frenan con `expo.out` en 2 s, 40 ms entre letras en orden aleatorio, y se quedan en la misma letra. Puede repetirse cada 6 s mientras se ve y no hay scroll (espera 1 s de calma).

Origen: Siena Film Foundation, títulos de película de la portada (copia `cloneText2`, `L.utils.random(8, 14)` repeticiones).

## HTML / Astro

```html
<h1 data-mk="text-roll">My Project X</h1>
<h2 data-mk="text-roll" data-mk-trigger="hover">Explorar</h2>
<h1 data-mk="text-roll" data-mk-interval="6000">Savoy</h1>
```

## React

```tsx
const ref = useRef<HTMLHeadingElement>(null);
const roll = useTextRoll(ref, { trigger: 'manual' });
<button onClick={() => roll.current?.play()}>Girar</button>
```

## API

`createTextRoll(el, { duration, stagger, turns, trigger, delay, interval })` → `{ play(), timelines, destroy }`.

| Opción | Por defecto | |
|---|---|---|
| `trigger` | `'load'` | `'scroll'`, `'hover'`, `'manual'` |
| `interval` | `0` | ms entre repeticiones (Siena: 6000) |
| `turns` | `[8, 14]` | repeticiones de la vuelta de cada letra |

## Accesibilidad

La raíz recibe `aria-label` y las letras partidas quedan ocultas a lectores. Con movimiento reducido el texto no se parte.
