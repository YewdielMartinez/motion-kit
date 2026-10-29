# popover

Panel flotante interactivo anclado a su botón, sobre la misma superficie que `menu` y `color-picker`: crece desde el botón (transformación de contenedor de `motion/morph.ts`) mientras su contenido entra en cascada como las opciones de un menú (desde 90 % y un blur de 4 px, 40 ms entre piezas), y al cerrar se pliega de vuelta en él. Se cierra con Escape, con un clic fuera o con cualquier `[data-mk-close]` de dentro, y el foco vuelve al botón.

Importa también `css/components/dialog.css` (o el CSS completo). La CLI lo copia: la entrada `requires` dialog.

## HTML / Astro

```html
<mk-popover class="mk-popover">
  <button class="mk-button" data-mk-popover-trigger>Filtros</button>
  <div data-mk-popover-content>
    <label class="mk-field">Estado <select>…</select></label>
    <button class="mk-button mk-button--primary" data-mk-close>Aplicar</button>
  </div>
</mk-popover>
```

`[data-mk-popover-content]` pasa a un `<dialog>` que crea el motor y vuelve a su sitio al destruirlo. También puedes escribir directamente `<dialog data-mk-popover-panel>`.

## React

```tsx
<Popover trigger={<button className="mk-button">Filtros</button>} onOpenChange={setOpen}>
  <FiltersForm />
</Popover>
```

Con `open` es controlado. `ref` da `open()` y `close()`.

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `label` | `label` | el texto del botón | Nombre accesible del panel. |
| `onOpenChange(open)` | — | — | Al abrirse o cerrarse. |

## API y eventos

`open()`, `close()`, `toggle()`, `isOpen`, `panel` (el `<dialog>`), `destroy()`. Evento `mk:open-change` con `{ open }`.

## Estilo

Esquinas de 20 px sobre `--mk-surface-1`, tan ancho como su contenido hasta 22rem, con 1rem de relleno. Se estiliza por clase (`.mk-popover-panel`), así la copia que se pliega al cerrar conserva su aspecto. En teléfonos el diálogo anclado se centra. Con movimiento reducido aparece sin crecer.
