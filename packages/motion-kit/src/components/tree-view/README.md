# tree-view

Árbol jerárquico con nodos expandibles, checkboxes y búsqueda. Una rama se abre por su altura (.32 s, curva signature) mientras sus hijos entran deslizándose desde un blur, 25 ms entre uno y otro, y su flecha gira; al cerrarse hace lo mismo al revés. La fila seleccionada va sobre una píldora que se desliza hasta cada nueva elección (.3 s, curva swing).

Con `checkable`, las casillas tienen tres estados: la palomita se dibuja sola y la casilla hace pop; una rama con solo algunos hijos marcados muestra un guion. Marcar una rama marca todo lo que tiene dentro. La búsqueda resalta las letras que coinciden (sin importar tildes ni mayúsculas), abre las ramas que las contienen y oculta lo demás; al borrarla vuelve lo que estaba abierto. `loadChildren()` llena una rama la primera vez que se abre (mientras tanto, una fila «Cargando…»).

## HTML / Astro

```html
<mk-tree-view class="mk-tree-view" checkable search="Filtrar carpetas" expanded="docs"
  nodes='[{"id":"docs","label":"Documentos","icon":"📁","children":[
            {"id":"cv","label":"Currículum.pdf","icon":"📄"},
            {"id":"facturas","label":"Facturas","icon":"📁","children":[{"id":"f1","label":"Enero"},{"id":"f2","label":"Febrero"}]}]},
          {"id":"fotos","label":"Fotos","icon":"🖼️","children":[{"id":"playa","label":"Playa"}]}]'></mk-tree-view>

<script>
  const tree = document.querySelector('mk-tree-view');
  tree.addEventListener('mk:check', (event) => console.log(event.detail.checked));
  tree.addEventListener('mk:select', (event) => console.log(event.detail.node));
</script>
```

`expanded="all"` abre todas las ramas; `search` sin texto activa la búsqueda con su texto por defecto.

## React

```tsx
const tree = useRef<TreeViewHandle>(null);

<TreeView ref={tree} nodes={carpetas} checkable checked={ids} onCheck={setIds} search expanded={['docs']} />;

tree.current?.expandAll();
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `nodes` | `nodes` (JSON) | `[]` | `{ id, label, children?, icon?, disabled?, hasChildren?, data? }[]`. |
| `checkable` | `checkable` | `false` | Casillas de tres estados. |
| `checked` | `checked` (lista con comas) | `[]` | Ids marcados (una rama marca lo que tiene dentro). |
| `expanded` | `expanded` (lista o `all`) | `[]` | Ramas abiertas al empezar; `true` abre todas. |
| `selected` | `selected` | — | Id seleccionado (sin casillas). |
| `search` | `search` | `false` | Campo de búsqueda; un texto es su marcador. |
| `label` | `label` | `'Árbol'` | Nombre accesible. |
| `loadChildren(node)` | — | — | Hijos de un nodo con `hasChildren`, la primera vez que se abre. |
| `renderLabel(node, element, query)` | — | — | Dibujar la etiqueta a mano (lo usan `json-viewer` y `file-explorer`). |
| `searchText(node)` | — | la etiqueta | El texto donde busca la búsqueda. |
| `onSelect(node)`, `onCheck(ids)`, `onExpand(node, abierto)` | — | — | Cada cambio. |

## API y eventos

`expand(id)`, `collapse(id)`, `toggle(id)`, `expandAll()`, `collapseAll()`, `reveal(id)` (abre lo que tiene encima y lo muestra), `select(id, notify = false)`, `setChecked(ids)`, `filter(texto)`, `setNodes(nodes)`, `focusItem(id)`, `selected`, `checked`, `expanded`, `element`, `destroy()`. Eventos `mk:select` con `{ id, node }`, `mk:check` con `{ checked }` y `mk:expand` con `{ id, expanded }`.

## Teclado

↑ ↓ mueven, → abre o entra, ← cierra o sube, Inicio y Fin van a los extremos, `*` abre las ramas hermanas, Intro selecciona, Espacio marca (o selecciona) y escribir salta a la etiqueta que empieza así. Desde la búsqueda, ↓ entra al árbol.

## Accesibilidad

Patrón de árbol de WAI-ARIA: `role="tree"` con `treeitem` que llevan `aria-level`, `aria-setsize`, `aria-posinset`, `aria-expanded`, `aria-selected` o `aria-checked` (`mixed` para el guion), y un solo elemento tabulable (tabindex móvil). Un estado discreto anuncia las coincidencias y cada casilla marcada. Con movimiento reducido las ramas se abren y la píldora salta sin animación.
