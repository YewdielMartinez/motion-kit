# depth-grid

Un grid de imágenes que llega desde la profundidad: cada imagen parte empujada hacia fuera del centro (900 px), hundida en la pantalla (hasta −3000 px), girada (hasta 160°), casi transparente (.05) y pequeña (.4), y se coloca en su sitio mientras el grid baja desde que su borde superior toca el centro de la pantalla hasta que su borde inferior toca el borde inferior. Primero las del centro; 0.15 s repartidos hacia los bordes. Sigue al scroll sin retraso (`lerp: .1` para suavizarlo).

Origen: Siena Film Foundation, página About (`Rv`, `Un`). Siena busca el timeline en segundos y las del borde se quedan al 85 %; aquí se usa el progreso y el grid termina montado.

## HTML / Astro

```html
<div data-mk="depth-grid" class="grid">
  <img src="1.jpg" alt=""> <img src="2.jpg" alt=""> …
</div>
```

Dale espacio de scroll alrededor: el recorrido va de `top center` a `bottom bottom`.

## React

```tsx
const ref = useRef<HTMLDivElement>(null);
useDepthGrid(ref);
```

## API

`createDepthGrid(root, { start, end, lerp, scroll })` → `{ seek(p), destroy }`.

## Accesibilidad

Con movimiento reducido el grid aparece montado. Las imágenes no cambian de orden en el DOM.
