# virtual-list

Lista optimizada para miles de elementos: en la página solo están las filas visibles y unas cuantas alrededor, y se reciclan al desplazarse. Las alturas pueden ser fijas (`itemHeight`, lo más rápido) o medirse al aparecer, con una estimación para las demás; si una fila de arriba cambia de alto, lo que estás viendo no se mueve.

Mientras te desplazas, una píldora acompaña el borde derecho con la posición («1 240 de 10 000») y se va con un blur cuando paras. `scrollToIndex()` se desliza hasta la fila (.6 s, curva signature; en un salto largo, recorre de golpe casi todo el camino y desliza el final) y la hace destellar. Con `selectable`, la lista es un `listbox`: un anillo se desliza entre filas al usar el teclado y la palomita de la fila elegida hace pop. `onEndReached()` trae más filas al llegar al final (una fila «Cargando…» mientras tanto y «No hay más elementos» cuando ya no hay). Las primeras filas entran en cascada desde un blur.

## HTML / Astro

```html
<mk-virtual-list class="mk-virtual-list" item-height="44" selectable="multiple" label="Contactos"
  items='["Ana Gómez","Luis Peña","Sofía Ruiz"]'></mk-virtual-list>

<script>
  const list = document.querySelector('mk-virtual-list');
  // Filas más ricas: dibuja cada una (se reciclan, así que dibújala completa cada vez).
  list.instance.setRenderer((person, index, row) => {
    row.innerHTML = '';
    const name = document.createElement('strong');
    name.textContent = person;
    row.append(name);
  });
  list.instance.scrollToIndex(1500, { align: 'center' });
</script>
```

También lee una `<ul>` escrita dentro, con una fila de texto por `<li>`.

## React

```tsx
const list = useRef<VirtualListHandle>(null);

<VirtualList
  ref={list}
  items={contactos}
  itemHeight={56}
  selectable="multiple"
  onSelect={(keys) => setElegidos(keys)}
  renderItem={(contacto) => <Contacto {...contacto} />}
  onEndReached={() => api.siguientePagina()}
/>;

list.current?.scrollToIndex(5000);
```

React dibuja solo las filas visibles; el motor las coloca, las mide y decide cuáles van.

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `items` | `items` (JSON) | la `<ul>` escrita | Las filas (cualquier valor). |
| `itemHeight` | `item-height` | — | Alto fijo de cada fila; sin él, las filas se miden. |
| `estimatedHeight` | `estimated-height` | `itemHeight` o `48` | Alto supuesto de una fila sin medir. |
| `overscan` | `overscan` | `6` | Filas extra dibujadas a cada lado. |
| `renderItem(item, index, row)` | — | su texto | Dibuja una fila (en React, `renderItem(item, index)` devuelve el contenido). |
| `itemText(item)` | — | `label`, `title`, `name` o el valor | El texto de una fila: dibujo por defecto, salto al escribir y anuncios. |
| `getKey(item, index)` | — | su `id`, o el índice | Clave estable de una fila. |
| `selectable` | `selectable` | `false` | `true` o `'single'`: una; `'multiple'`: varias (clic alterna, Mayús toma un rango). |
| `selected` | `selected` (lista con comas) | `[]` | Claves elegidas. |
| `label` | `label` | `'Lista'` | Nombre accesible. |
| `emptyLabel` | `empty-label` | `'Sin elementos'` | Texto sin filas. |
| `onSelect(keys, items)` | — | — | Cambió lo elegido. |
| `onActivate(item, index)` | — | — | Intro o doble clic en una fila. |
| `onEndReached()` | — | — | Más filas al final: resuelve con ellas, con `[]` cuando no hay más, o sin nada si tú las agregas a `items` (lo natural en React). Con la lista vacía, pide la primera página. |

## API y eventos

`setItems(items)`, `append(items)`, `scrollToIndex(index, { align: 'auto' \| 'start' \| 'center' \| 'end', animate = true })`, `refresh()`, `select(keys)`, `setRenderer(fn)`, `items`, `range`, `selected`, `container`, `destroy()`. Evento `mk:select` con `{ keys, items }`. El núcleo de ventanas (`createSizes`) también se exporta.

## Variables CSS

`--mk-vl-height` (alto visible, `24rem`).

## Teclado

En una lista elegible: ↑ ↓, Re Pág, Av Pág, Inicio y Fin mueven el anillo; Espacio elige; Intro elige y activa; Mayús + flechas amplía en modo múltiple, y escribir salta a la fila que empieza así. Una lista que no es elegible se desplaza con las teclas de siempre.

## Accesibilidad

Cada fila dice su posición en el total (`aria-posinset` y `aria-setsize`), aunque no estén todas en la página. En modo elegible, el foco se queda en la lista y `aria-activedescendant` apunta a la fila activa, que siempre está dibujada. Un estado discreto anuncia lo elegido y las filas que llegan. Con movimiento reducido no hay deslizamientos, destellos ni cascadas.
