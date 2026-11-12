# command-search

Paleta de comandos en un `<dialog>` modal sobre vidrio oscuro. Se abre con ⌘K / Ctrl+K o con un botón `[data-mk-command-open]` y crece desde el botón que la abre (o desde el disparador visible con ⌘K/Ctrl+K) y se pliega de vuelta en él al cerrar: el color del botón se funde en el panel y la forma viaja 0,7 s; `open(origen)` elige otro control y `open(null)` la abre en su sitio. Al escribir filtra por coincidencia aproximada (letras en orden, sin tildes ni mayúsculas) y marca las letras con `<mark>` creado como texto. Los resultados se agrupan; una píldora se desliza bajo el activo con la curva swing. Los resultados largos se desplazan con la barra de [`scroll-area`](../scroll-area/README.md), clara sobre el vidrio oscuro; el foco sigue en el campo.

```html
<mk-command-search class="mk-command-search" items='[{"id":"charts","label":"Charts","group":"Páginas","href":"/chart"},{"id":"chart","label":"Chart","group":"Componentes","href":"/chart"}]'>
  <button data-mk-command-open>Buscar… <kbd>⌘K</kbd></button>
</mk-command-search>
```

`defineElements()`, `createCommandSearch(root, options)` o `<CommandSearch items={commands} onSelect={run} />`.

`CommandItem`: `{id, label, group?, keywords?, hint?, href?, icon?}`.

| Opción | Por defecto | |
| --- | --- | --- |
| `items` | `[]` | Resultados (o comandos a filtrar). |
| `placeholder` | `'Buscar…'` | |
| `emptyLabel` | `'Sin resultados'` | Estado vacío (no se muestra mientras `loading`). |
| `label` | `'Buscar'` | Nombre accesible de la paleta. |
| `shortcut` | `true` | ⌘K / Ctrl+K abre y cierra. |
| `limit` | `50` | Máximo de resultados mostrados. |
| `filter` | `true` | `false`: los items ya son los resultados (del servidor); se muestran en el orden dado, sin filtrar ni reordenar. |
| `highlight` | = `filter` | Marca las letras coincidentes con `<mark>`. |
| `loading` | `false` | El vidrio del campo se convierte en un anillo que gira, filas esqueleto en lugar del vacío, `aria-busy` en la lista, «Buscando…» anunciado; los resultados anteriores quedan atenuados. |
| `debounce` | `0` | ms de pausa al escribir antes de `onQueryChange` / `mk:query` (el filtrado local no espera). |
| `labels` | | `{results, count, loading, navigate, select}`; `count` admite `{count}`. Por defecto en español. |
| `onQueryChange(query)` | | Lo que se escribe; `''` cuando reabrir limpia el campo. |
| `onSelect(item)`, `onOpenChange(open)` | | |

API: `open(origen?)`, `close()`, `setItems(items)`, `setLoading(bool)`, `isOpen`, `query`, `loading`, `destroy()`. `setItems` actualiza en su sitio: la consulta, el foco y el resultado activo (por `id`) se mantienen y solo las filas nuevas entran con desenfoque. Eventos `mk:select` `{item}` (cancelable: si nadie lo cancela y el item tiene `href`, navega), `mk:query` `{query}`, `mk:open` `{origin}`, `mk:close`. Utilidad `matchScore(query, text)`.

Búsqueda en servidor (React: `items` y `loading` se actualizan sin reconstruir la paleta, un array nuevo con el mismo contenido no hace nada y `labels` solo la reconstruye si cambia su contenido):

```tsx
const [items, setItems] = useState<CommandItem[]>([]);
const [loading, setLoading] = useState(false);
<CommandSearch items={items} filter={false} loading={loading} debounce={200}
  onQueryChange={async (q) => { setLoading(true); setItems(await api.search(q)); setLoading(false); }} />
```

En HTML: `<mk-command-search filter="false" debounce="200">`, escucha `mk:query`, alterna el atributo `loading` y asigna `items` (o `el.setItems()` / `el.setLoading()`); ninguno de los dos recrea la paleta. Otro idioma: `labels='{"results":"Results","count":"{count} results","loading":"Searching…","navigate":"Navigate","select":"Select"}'`.

Teclado: flechas, Inicio, Fin, Enter y Escape; el puntero también mueve el activo. Semántica combobox + listbox con `aria-activedescendant` y un estado que anuncia cuántos resultados hay. Al cerrar, el foco vuelve a quien la abrió. El botón de origen se oculta mientras la paleta está abierta y reaparece al plegarse. Movimiento reducido: aparece y se mueve sin animación; el anillo y las filas esqueleto quedan quietos.
