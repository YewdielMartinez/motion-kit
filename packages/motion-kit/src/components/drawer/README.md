# drawer

Panel lateral izquierdo/derecho u hoja inferior sobre el motor de [dialog](../dialog/README.md): `<dialog>` nativo, foco, Escape, fondo, botones de cierre, retorno de foco al disparador y bloqueo del scroll de la página mientras es modal. Los laterales entran deslizándose desde su lado (curva de la hoja, 0.72 s); el inferior es la variante `sheet` existente, con arrastre para cerrar.

```html
<button type="button" class="mk-button" data-mk-open="filtros">Filtros</button>
<mk-drawer id="filtros" side="left" heading="Filtros" description="Acota la lista">
  <label class="mk-field">…</label>
  <footer data-mk-part="footer"><button class="mk-button" data-mk-close>Aplicar</button></footer>
</mk-drawer>
```

`defineElements()`; `createDrawer(dialog, { side: 'left' })` sobre un `<dialog class="mk-dialog">` propio con partes `header`, `title`, `description`, `body`, `footer`, `close`. React:

```tsx
<Drawer.Root side="right" onOpenChange={setOpen}>
  <Drawer.Trigger className="mk-button">Detalles</Drawer.Trigger>
  <Drawer.Content>
    <Drawer.Header><Drawer.Title>Pedido</Drawer.Title><Drawer.Close /></Drawer.Header>
    <Drawer.Body>…</Drawer.Body>
    <Drawer.Footer><button data-mk-close>Listo</button></Drawer.Footer>
  </Drawer.Content>
</Drawer.Root>
```

Opciones: `side='right'|'left'|'bottom'` y las de Dialog salvo variante, ubicación y ventana flotante (`backdrop`, `closeOnBackdrop`, `modal`, `drag` sólo abajo, `triggers`, `labels`, `onOpen`, `onClose`). Instancia igual que Dialog: `open(origin?)`, `close()`, `toggle()`, `isOpen`, `destroy()`; eventos `mk:open`, `mk:close` (cancelable) y `mk:closed`. `useDrawer()` da `{open, setOpen, side, instance}`. `Drawer.Root` acepta `open`, `defaultOpen` y `onOpenChange`.

El cierre desliza una copia inerte para devolver el foco al momento. El custom element mueve sus hijos al `<dialog>` y los devuelve al desconectarse. Variables: `--mk-drawer-width` (400px), las de `.mk-dialog`. En móvil el lateral ocupa hasta el 88 % del ancho. Movimiento reducido abre y cierra sin desplazamiento.
