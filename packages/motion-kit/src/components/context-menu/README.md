# context-menu

Menú contextual sobre el motor de [menu](../menu/README.md): misma superficie translúcida, cascada de opciones, flechas/Inicio/Fin, Enter, Escape, opciones deshabilitadas y separadores. Se abre con clic derecho en el puntero, con la tecla Menú o Shift+F10 junto al elemento enfocado, y con pulsación larga en táctil. Aparece con escala donde se abre (sin morph desde un origen invisible), se mantiene dentro del viewport y devuelve el foco al elemento enfocado antes de abrir.

```html
<mk-context-menu class="mk-context-menu">
  <article class="file-tile">Informe.pdf</article>
  <dialog class="mk-dialog mk-menu" data-mk-context-menu aria-label="Acciones del archivo">
    <button data-mk-item data-mk-value="open">Abrir</button>
    <button data-mk-item data-mk-value="rename">Renombrar</button>
    <hr data-mk-separator />
    <button data-mk-item data-mk-value="delete" disabled>Eliminar</button>
  </dialog>
</mk-context-menu>
```

`defineElements()` o `createContextMenu(root, options)`; el área es `[data-mk-context-trigger]` o, si no hay, el root (recibe `tabindex="0"` si no es enfocable). React:

```tsx
<ContextMenu
  label="Acciones"
  onSelect={(value) => run(value)}
  menu={<><ContextMenu.Item value="open">Abrir</ContextMenu.Item><ContextMenu.Separator /><ContextMenu.Item value="delete" disabled>Eliminar</ContextMenu.Item></>}
>
  <FileTile />
</ContextMenu>
```

Opciones: las de Menu (`variant`, `closeOnSelect`, `onSelect`, `labels`…) más `overrideEditable` (por defecto los inputs y el texto editable conservan el menú del navegador), `longPress=550` ms (0 lo desactiva) y `onOpenChange(open)`. API: `openAt(x, y, origin?)`, `open(origin?)`, `close()`, `isOpen`, `menu`, `destroy()`. Eventos de Menu/Dialog: `mk:select` `{value, item}`, `mk:open`, `mk:closed`. El área recibe `aria-haspopup="menu"` y `aria-expanded` mientras está abierto.

En móvil (menos de 680 px) el menú se centra como el resto de menús anclados. `destroy()` cierra sin animación y restaura atributos.
