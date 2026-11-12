# sortable

Arrastre para reordenar listas y mover elementos entre grupos:

- **Levantar:** pasados 6 px el elemento se convierte en una copia flotante (0.18 s, `power2.out`) que crece un 3 % y gana sombra. El hueco que deja queda invisible.
- **Seguir:** la copia sigue al puntero con un resorte (rigidez 1100, amortiguación 38; más pesada cuanto más grande) y se inclina según la velocidad y la aceleración, como si colgara del punto por donde la agarraste (resorte 170/13, hasta 14°).
- **Hacer sitio:** los demás no cambian de sitio en el DOM mientras arrastras: se deslizan (0.62 s, resorte .52) para abrir el hueco donde caería.
- **Soltar:** la copia aterriza en su sitio nuevo (0.42 s, resorte .62) y, si cambia de lista, se funde con una copia con el estilo de la lista nueva (0.28 s).
- **Bordes:** cerca del borde (56 px) el contenedor que hace scroll se desplaza solo, hasta 16 px por frame.
- **Rejillas:** en una rejilla (CSS grid o flex-wrap) cada elemento es una casilla medida al empezar; el puntero elige la casilla más cercana y los demás viajan a su nueva casilla en ambos ejes (mismo resorte). Se detecta sola cuando los elementos saltan de fila, o con `axis: 'grid'`.
- **Cancelar:** Escape (o soltar donde estaba) la devuelve a su sitio.

En pantallas táctiles solo se arrastra desde `[data-mk-sort-handle]`, para que la lista siga haciendo scroll. Teclado: Espacio o Enter levanta, flechas arriba/abajo mueven, izquierda/derecha cambian de lista, Espacio o Enter suelta, Escape lo devuelve; cada paso se anuncia. En una fila (`x`) es al revés: izquierda/derecha mueven, arriba/abajo cambian de lista. En una rejilla izquierda/derecha avanzan una posición y arriba/abajo pasan a la fila vecina (al elemento más cercano en horizontal); pasado el borde, a la lista anterior (al final) o siguiente (al principio).

## HTML / Astro

```html
<ul data-mk="sortable" class="lista">
  <li data-mk-item data-mk-id="1">Comprar pan</li>
  <li data-mk-item data-mk-id="2">Llamar a Ana</li>
  <li data-mk-item data-mk-id="3">Pagar la luz <button data-mk-sort-handle aria-label="Mover">⋮⋮</button></li>
</ul>

<script>
  import { autoInit } from '@yewdiel21/motion-kit/auto';
  autoInit();
  document.querySelector('.lista').addEventListener('mk:reorder', (event) => {
    const { id, toIndex, afterId } = event.detail;
    guardarOrden(id, afterId); // el DOM ya está reordenado
  });
</script>
```

Varias listas (kanban):

```html
<div data-mk="sortable" class="tablero">
  <ul data-mk-sortable-group="pendiente" aria-label="Pendiente">…</ul>
  <ul data-mk-sortable-group="hecho" aria-label="Hecho">…</ul>
  <ul data-mk-sortable-group="archivo" data-mk-sortable-locked>…</ul>
</div>
```

Rejilla:

```html
<ul data-mk="sortable" class="rejilla" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">
  <li data-mk-item data-mk-id="fotos">Fotos</li>
  <li data-mk-item data-mk-id="mapas">Mapas</li>
  …
</ul>
```

Con JS: `createSortable(el, opciones)`. Atributos de opciones: `data-mk-axis="grid"`, `data-mk-handle`, `data-mk-mutate="false"`, `data-mk-auto-scroll="false"`.

## React

```tsx
const ref = useRef<HTMLUListElement>(null);
const [tareas, setTareas] = useState(lista);
useSortable(ref, {
  onReorder: ({ fromIndex, toIndex }) => setTareas((t) => moveItem(t, fromIndex, toIndex)),
});

<ul ref={ref}>
  {tareas.map((t) => (
    <li key={t.id} data-mk-item data-mk-id={t.id}>{t.titulo}</li>
  ))}
</ul>
```

En React el motor no toca el orden del DOM (`mutate: false`): llama `onReorder`, espera a que React pinte el nuevo orden y aterriza ahí. Si tu estado no cambia (por ejemplo, el servidor lo rechaza), todo vuelve a su sitio.

## API

`createSortable(root, opciones)` → `{ cancel(), dragging, destroy }`.

| Opción | Por defecto | Qué hace |
|---|---|---|
| `mutate` | `true` (`false` en `useSortable`) | El motor mueve el elemento en el DOM al soltar |
| `axis` | `'auto'` | `'y'` (columna), `'x'` (fila), `'grid'` (rejilla que salta de fila). `auto` lo lee de dónde están los elementos en cada grupo: uno por fila → `y`, una sola fila → `x`, varias filas con varios → `grid`. En `useSortable`, cambiarlo reinicia el motor |
| `handle` | `false` | Solo se arrastra desde `[data-mk-sort-handle]` (siempre en táctil) |
| `autoScroll` | `true` | Desplaza el contenedor cerca de los bordes |
| `follow` | `{ stiffness: 1100, damping: 38 }` | Resorte de la copia flotante |
| `labels` | español | `lifted`, `moved`, `dropped` (funciones de posición y total), `cancelled` |
| `onReorder` | — | `(detalle) => void` |

`detalle` (también en el evento `mk:reorder`, cancelable): `id`, `item`, `fromGroup`, `toGroup`, `fromIndex`, `toIndex`, `groupChanged`, `afterId`, `beforeId` (el vecino en el destino, para guardar el orden en un servidor). `moveItem(lista, desde, hasta)` mueve una entrada de un array.

Partes: `[data-mk-item]` con `data-mk-id`, `[data-mk-sort-handle]`, `[data-mk-sortable-group]` (opcional; `data-mk-sortable-locked` no acepta elementos). Durante el arrastre: `[data-mk-sorting]` en la raíz, `[data-mk-dragging]` en el hueco, `[data-mk-sortable-clone]` en la copia; levantado con teclado: `[data-mk-sort-grabbed]`.

## Variables CSS

`--mk-sortable-shadow` (sombra de la copia; usa `--mk-lift`, de 0 a 1).

## Accesibilidad

Los elementos sin asa reciben `tabindex="0"` para poder levantarlos con el teclado; los anuncios van a una región `aria-live`. Un clic corto (menos de 6 px) sigue siendo un clic; tras arrastrar, el clic se descarta. Los controles dentro de un elemento (botones, enlaces, campos) no inician el arrastre. Con movimiento reducido la copia sigue al puntero sin resorte ni inclinación y aterriza al instante.
