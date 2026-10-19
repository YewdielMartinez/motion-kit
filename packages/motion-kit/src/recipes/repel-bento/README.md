# repel-bento

Bento con entrada spring y repulsión de tarjetas vecinas (Dousan).

```html
<div class="mk-repel-bento" data-mk="repel-bento"><article>Uno</article><article>Dos</article></div>
```

```ts
import { createRepelBento } from '@yewdiel21/motion-kit';
import { useRepelBento } from '@yewdiel21/motion-kit/react';
import '@yewdiel21/motion-kit/css';
const instance = createRepelBento(root);
instance.destroy();
```

`distance` máximo 30 px; `breakpoint` 1024. Entrada con spring 60/15 y desfase .006 s; repulsión de vecinos min(5000/distancia,30) con spring 300/25. `play()` repite la entrada; `reset()` vuelve al reposo. Bajo el breakpoint, puntero grueso y movimiento reducido no hay repulsión. Origen: Dousan `desktop-card-enter` y `neighbor-card-repulsion`.

Vanilla declarativo: `autoInit(root)`. React: `useRepelBento(ref, options, deps)` devuelve una ref a la instancia; se destruye al desmontar. Con movimiento reducido no se ejecuta movimiento decorativo. `destroy()` restaura atributos y estilos y quita listeners, observers y nodos generados.

Desde 0.8.0. Parámetros investigados en `REA - Dousan OFFFICE Siena/`; implementación propia, sin código ni assets de esos sitios.
