# infinite-reel

Reel infinito horizontal o vertical con rueda, arrastre e inercia.

```html
<div class="mk-infinite-reel" data-mk="infinite-reel" aria-label="Películas">
  <div data-mk-reel-track><article>Uno</article><article>Dos</article></div>
</div>
```

```ts
import { createInfiniteReel } from '@yewdiel21/motion-kit';
import { useInfiniteReel } from '@yewdiel21/motion-kit/react';
import '@yewdiel21/motion-kit/css';
const instance = createInfiniteReel(root);
instance.destroy();
```

Opciones: `axis: 'x' | 'y'` (x), `speed` px/frame (0), `friction` (.95). `moveBy(px)`, `pause()`, `resume()`, `position`. Rueda, arrastre, flechas y Espacio cuando tiene foco. Copias con aria-hidden/inert y sin IDs. Movimiento reducido: scroll nativo sin copias, ticker ni inercia.

Vanilla declarativo: `autoInit(root)`. React: `useInfiniteReel(ref, options, deps)` devuelve una ref a la instancia; se destruye al desmontar. Con movimiento reducido no se ejecuta movimiento decorativo. `destroy()` restaura atributos y estilos y quita listeners, observers y nodos generados.

Desde 0.8.0.
