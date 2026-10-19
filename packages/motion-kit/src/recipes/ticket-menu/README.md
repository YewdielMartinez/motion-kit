# ticket-menu

Menú boleto de Siena sobre menu: recorte, filas escalonadas, teclado y foco.

```html
<button data-mk-open="sections">Secciones</button>
<dialog id="sections" class="mk-dialog mk-menu" data-mk="ticket-menu" aria-label="Secciones">
  <button data-mk-item>Archivo</button><button data-mk-item>Contacto</button>
</dialog>
```

```ts
import { createTicketMenu } from '@yewdiel21/motion-kit';
import { useTicketMenu } from '@yewdiel21/motion-kit/react';
import '@yewdiel21/motion-kit/css';
const instance = createTicketMenu(root);
instance.destroy();
```

`createTicketMenu(dialog, MenuOptions)` reutiliza el motor de menú. También `<mk-menu ticket>` y `<Menu.Root ticket>`. Apertura por clip-path .9 s; filas desde yPercent 150, 1.1 s, stagger .02. `open(origin?)`, `close()`, `toggle()`, `items`, `isOpen`. Origen: Siena `siena.menu.expand` y `siena.menu.details`; adaptación de sus grid rows a un diálogo local.

Vanilla declarativo: `autoInit(root)`. React: `useTicketMenu(ref, options, deps)` devuelve una ref a la instancia; se destruye al desmontar. Con movimiento reducido no se ejecuta movimiento decorativo. `destroy()` restaura atributos y estilos y quita listeners, observers y nodos generados.

Desde 0.8.0. Parámetros investigados en `REA - Dousan OFFFICE Siena/`; implementación propia, sin código ni assets de esos sitios.
