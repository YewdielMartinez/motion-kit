# rotator

Rotador de testimonios con autoplay, pausa al enfocar y controles manuales (Dousan).

```html
<div class="mk-rotator" data-mk="rotator"><blockquote>Uno</blockquote><blockquote>Dos</blockquote></div>
```

```ts
import { createRotator } from '@yewdiel21/motion-kit';
import { useRotator } from '@yewdiel21/motion-kit/react';
import '@yewdiel21/motion-kit/css';
const instance = createRotator(root);
instance.destroy();
```

`interval` 8000 ms, `autoplay` true, `index` 0, `onChange(index)`. `select(index)`, `next()`, `previous()`, `index`. Pausa al señalar, enfocar o esconder la pestaña; los controles reinician el intervalo. Solo la pieza activa es visible y accesible. Entrada opacity/y 5 a 0, .25 s. Origen: testimonios de Dousan.

Vanilla declarativo: `autoInit(root)`. React: `useRotator(ref, options, deps)` devuelve una ref a la instancia; se destruye al desmontar. Con movimiento reducido no se ejecuta movimiento decorativo. `destroy()` restaura atributos y estilos y quita listeners, observers y nodos generados.

Desde 0.8.0. Parámetros investigados en `REA - Dousan OFFFICE Siena/`; implementación propia, sin código ni assets de esos sitios.
