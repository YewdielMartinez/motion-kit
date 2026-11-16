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

Opciones: `side='right'|'left'|'bottom'` y las de Dialog salvo variante, ubicación y ventana flotante (`backdrop`, `closeOnBackdrop`, `modal`, `drag` sólo abajo, `triggers`, `onOpen`, `onClose`).

| Opción | Atributo / prop | Por defecto | Qué hace |
|---|---|---|---|
| `size` | `size` (sm, md, lg) · prop de `Drawer.Content` | `md` | Ancho del lateral: 320, 400 o 560 px (abajo: 480, 640, 800). Cambia en vivo, sin cerrar |
| `dividers` | `dividers` · prop de `Drawer.Content` | `false` | Línea fina bajo la cabecera y sobre el pie |
| `labels` | `labels` (JSON) y `close-label` · prop de `Drawer.Root` | `{ close: 'Cerrar' }` | Textos accesibles; `Drawer.Close` los usa y cambian en vivo |

Instancia igual que Dialog: `open(origin?)`, `close()`, `toggle()`, `isOpen`, `destroy()`; eventos `mk:open`, `mk:close` (cancelable) y `mk:closed`. `useDrawer()` da `{open, setOpen, side, instance}`. `Drawer.Root` acepta `open`, `defaultOpen` y `onOpenChange`.

El cierre desliza una copia inerte para devolver el foco al momento. El custom element mueve sus hijos al `<dialog>` y los devuelve al desconectarse. En móvil el lateral ocupa hasta el 88 % del ancho. Movimiento reducido abre y cierra sin desplazamiento.

## Personalización

Cada variable se lee donde se usa, con el valor de siempre como respaldo: vale puesta en `<mk-drawer>`, en un ancestro, en `:root` o en el `<dialog>`, y llega a la copia que desliza al cerrar. Además valen las de [dialog](../dialog/README.md) (`--mk-dialog-padding`, `-border`, `-color`, `-muted`, `-divider`, `-close-size`, `-backdrop-blur`, `-scrim-color`, `-scrim-amount`).

| Variable | Por defecto | Qué cambia |
|---|---|---|
| `--mk-drawer-width` | 400px (`size`) | Ancho del lateral; en el inferior, el ancho máximo (640px). Tiene prioridad sobre `size` |
| `--mk-drawer-inset` | 8px | Distancia del lateral a los bordes de la pantalla |
| `--mk-drawer-radius` | `--mk-dialog-radius` (40px) | Radio de las esquinas |
| `--mk-drawer-bg` | `--mk-dialog-bg` (`--mk-surface-2`) | Superficie |
| `--mk-drawer-shadow` | `--mk-dialog-shadow` | Sombra |
| `--mk-drawer-scrim` | `--mk-dialog-scrim` (`--mk-scrim` al 32 %) | Velo completo |
