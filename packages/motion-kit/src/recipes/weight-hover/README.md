# weight-hover

Cada letra adelgaza al acercarse el puntero, como el titular y el «SAY HELLO» de DOVV Studio. El valor del eje sale de `reposo + (cerca − reposo) · smoothstep(1 − distancia / radio)`. Cada frame recorre un 10 % de lo que falta, y el bucle se detiene cuando ninguna letra se mueve más de media unidad. Valores de la referencia: reposo 900, cerca 200 y radio 400 px (380 en el contacto).

Necesita una fuente variable con el eje (por defecto `wght`), por ejemplo Archivo, Inter o Roboto Flex; con una fuente estática no hay efecto. Funciona con cualquier texto y `<br>`: las letras visibles son `aria-hidden` y una copia `.mk-sr-only` conserva el texto completo para lectores de pantalla.

## Vanilla / Astro

```html
<h2 class="mk-weight-hover" data-mk="weight-hover" data-mk-rest="900" data-mk-near="200" data-mk-radius="400"
    style="font-family: 'Archivo', sans-serif">WE BUILD SITES<br>THAT MOVE PEOPLE</h2>
```

Con `autoInit()` las opciones van como `data-mk-<opción>`. Sin `autoInit`: `createWeightHover(el, opciones)`, que devuelve `pointAt({x, y} | null)` y `destroy()`.

## React

```tsx
const ref = useRef<HTMLHeadingElement>(null);
useWeightHover(ref, { rest: 900, near: 200, radius: 400 });
return <h2 ref={ref} className="mk-weight-hover">SAY HELLO</h2>;
```

## Opciones

| Opción | Por defecto | Qué hace |
|---|---|---|
| `rest` | `900` | Valor del eje lejos del puntero |
| `near` | `200` | Valor bajo el puntero |
| `radius` | `400` | Alcance en px |
| `axis` | `'wght'` | Eje variable (4 letras) |
| `lerp` | `0.1` | Fracción del camino por frame |
| `anyPointer` | `false` | Reaccionar también a táctil y lápiz; la referencia sólo usa ratón |

## Accesibilidad

El texto no cambia, sólo su grosor. Con movimiento reducido no parte el texto ni anima. `destroy()` restaura los nodos originales.
