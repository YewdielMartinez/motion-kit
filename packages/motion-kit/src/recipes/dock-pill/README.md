# dock-pill

Indicador spring que sigue la opción activa de un dock (Dousan).

```html
<nav class="mk-dock-pill" data-mk="dock-pill" aria-label="Secciones">
  <button data-mk-dock-item>Inicio</button><button data-mk-dock-item>Archivo</button>
</nav>
```

```ts
import { createDockPill } from '@yewdiel21/motion-kit';
import { useDockPill } from '@yewdiel21/motion-kit/react';
import '@yewdiel21/motion-kit/css';
const instance = createDockPill(root);
instance.destroy();
```

`index` (o aria-current="page" existente), `onSelect(index,item)`. `select(index)`, `index`; evento `mk:select`. Medición de la opción activa con ResizeObserver, indicador spring 380/30. Flechas, Home/End; evita opciones deshabilitadas. Conserva los enlaces y la navegación del consumidor. Origen: `activeTabPill` del dock móvil de Dousan.

Vanilla declarativo: `autoInit(root)`. React: `useDockPill(ref, options, deps)` devuelve una ref a la instancia; se destruye al desmontar. Con movimiento reducido no se ejecuta movimiento decorativo. `destroy()` restaura atributos y estilos y quita listeners, observers y nodos generados.

Desde 0.8.0. Parámetros investigados en `REA - Dousan OFFFICE Siena/`; implementación propia, sin código ni assets de esos sitios.
