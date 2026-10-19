# mask-text

El texto sale de su máscara: cada línea (o palabra, o letra) vive en un recorte y sube desde abajo (`yPercent 100 → 0`, 1.2 s `expo.out`, retardo 0.1 s, 20 ms entre piezas) cuando el 80 % del bloque está en pantalla. Al salir de la pantalla vuelve a esconderse, así que se repite cada vez que regresa (salvo `once`). SplitText lo vuelve a partir al cambiar el tamaño o al cargar la fuente, algo que OFFFICE no hacía.

Origen: OFFFICE (offficestud.io) `masked-type`; Siena usa el mismo gesto en los títulos de película partiendo de 120 %.

## HTML / Astro

```html
<h2 data-mk="mask-text">Office for future furnishing</h2>
<p data-mk="mask-text" data-mk-by="words" data-mk-once>Texto que entra palabra a palabra.</p>
<h1 data-mk="mask-text" data-mk-y="120" data-mk-trigger="load">Savoy</h1>
```

## React

```tsx
const ref = useRef<HTMLHeadingElement>(null);
const text = useMaskText(ref, { by: 'lines' });
<h2 ref={ref} data-mk="mask-text">Office for future furnishing</h2>
// text.current?.hide() antes de cambiar de página
```

## API

`createMaskText(el, { by, y, duration, ease, delay, stagger, trigger, once })` → `{ play(), hide(), split, destroy }`.

| Opción | Por defecto | |
|---|---|---|
| `by` | `'lines'` | `'words'`, `'chars'` |
| `y` | `100` | % desde el que sube cada pieza |
| `trigger` | `'scroll'` | `'load'`, `'manual'` |
| `once` | `false` | no vuelve a esconderse al salir |

`hide()` es la salida de OFFFICE: todas bajan a su recorte con 2 ms entre piezas.

## Accesibilidad

La raíz recibe `aria-label` con el texto completo y las piezas quedan ocultas a lectores (SplitText `aria: 'auto'`); `destroy()` lo deshace. Con movimiento reducido no se parte ni se esconde nada.
