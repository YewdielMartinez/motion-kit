# command-search

Paleta de comandos en un `<dialog>` modal sobre vidrio oscuro. Se abre con ⌘K / Ctrl+K o con un botón `[data-mk-command-open]` y crece desde el botón que la abre (o desde el disparador visible con ⌘K/Ctrl+K) y se pliega de vuelta en él al cerrar: el color del botón se funde en el panel y la forma viaja 0,7 s; `open(origen)` elige otro control y `open(null)` la abre en su sitio. Al escribir filtra por coincidencia aproximada (letras en orden, sin tildes ni mayúsculas) y marca las letras con `<mark>` creado como texto. Los resultados se agrupan; una píldora se desliza bajo el activo con la curva swing. Los resultados largos se desplazan con la barra de [`scroll-area`](../scroll-area/README.md), clara sobre el vidrio oscuro; el foco sigue en el campo.

```html
<mk-command-search class="mk-command-search" items='[{"id":"charts","label":"Charts","group":"Páginas","href":"/chart"},{"id":"chart","label":"Chart","group":"Componentes","href":"/chart"}]'>
  <button data-mk-command-open>Buscar… <kbd>⌘K</kbd></button>
</mk-command-search>
```

`defineElements()`, `createCommandSearch(root, options)` o `<CommandSearch items={commands} onSelect={run} />`.

`CommandItem`: `{id, label, group?, keywords?, hint?, href?, icon?}`. Opciones: `items`, `placeholder='Buscar…'`, `emptyLabel='Sin resultados'`, `label`, `shortcut=true`, `limit=50`, `onSelect(item)`, `onOpenChange(open)`. API: `open(origen?)`, `close()`, `setItems(items)`, `isOpen`, `destroy()`. Eventos `mk:select` `{item}` (cancelable: si nadie lo cancela y el item tiene `href`, navega), `mk:open` `{origin}`, `mk:close`. Utilidad `matchScore(query, text)`.

Teclado: flechas, Inicio, Fin, Enter y Escape; el puntero también mueve el activo. Semántica combobox + listbox con `aria-activedescendant` y un estado que anuncia cuántos resultados hay. Al cerrar, el foco vuelve a quien la abrió. El botón de origen se oculta mientras la paleta está abierta y reaparece al plegarse. Movimiento reducido: aparece y se mueve sin animación.
