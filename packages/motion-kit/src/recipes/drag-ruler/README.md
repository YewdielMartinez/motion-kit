# drag-ruler

Regla numérica arrastrable de 60 px por unidad, paso y teclado (Dousan).

```html
<div class="mk-drag-ruler" data-mk="drag-ruler" aria-label="Años de experiencia" data-mk-value="8"></div>
```

```ts
import { createDragRuler } from '@yewdiel21/motion-kit';
import { useDragRuler } from '@yewdiel21/motion-kit/react';
import '@yewdiel21/motion-kit/css';
const instance = createDragRuler(root);
instance.destroy();
```

`min` 0, `max` 8, `step` .1, `value` max, `pixelsPerUnit` 60, `onChange(value)`. `set(value)`, `value`; evento `mk:change` con detail.value. Role slider, aria-valuemin/max/now y nombre accesible provisto por el consumidor. Flechas, Home/End y PageUp/PageDown. Drag usa pointer capture, respeta pointercancel. Origen: regla de años de Dousan; marcas generadas según el rango, sin su formulario.

Vanilla declarativo: `autoInit(root)`. React: `useDragRuler(ref, options, deps)` devuelve una ref a la instancia; se destruye al desmontar. Con movimiento reducido no se ejecuta movimiento decorativo. `destroy()` restaura atributos y estilos y quita listeners, observers y nodos generados.

Desde 0.8.0. Parámetros investigados en `REA - Dousan OFFFICE Siena/`; implementación propia, sin código ni assets de esos sitios.
