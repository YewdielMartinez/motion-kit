# Not found

Estado 404 con ilustración vectorial original: dos cuatros y un pequeño portal en lugar del cero. Su entrada combina blur escalonado y un asentamiento `swatch`; permanece quieto después. Usa superficies del tema y reserva el acento para la brújula.

```ts
import { createNotFound } from '@yewdiel21/motion-kit';
import '@yewdiel21/motion-kit/css/not-found';
const missing = createNotFound(document.querySelector('#missing'), {
  brand: 'Mi biblioteca', homeHref: '/library',
});
// missing.replay(); missing.destroy();
```

`NotFoundOptions`: `brand` (Motion Kit), `title`, `description`, `homeHref` (/), `homeLabel`, `backLabel`, `showBack` (true), `onBack`. El enlace Home navega a su href real. Back llama `history.back()`; se desactiva cuando no hay entrada previa. `onBack` permite que un router posea la acción. `NotFoundInstance`: `replay()`, `destroy()`. Todo el contenido configurable se inserta como texto, no como HTML.

```tsx
<NotFound brand="Mi biblioteca" homeHref="/library" instanceRef={missingRef} />
```

`NotFoundProps` añade atributos de div e `instanceRef`; el motor posee todos los hijos, por lo que filtra `children` y `dangerouslySetInnerHTML` en ejecución. Cambiar copy o destinos actualiza la instancia. Movimiento reducido conserva toda la navegación y muestra el estado completo inmediatamente.

```html
<mk-not-found brand="Mi biblioteca" home-href="/library" title="No encontramos esa lectura."></mk-not-found>
```

`defineNotFound()` registra `MkNotFoundElement`; atributos `brand`, `title`, `description`, `home-href`, `home-label`, `back-label`, `show-back`. El contenido usa heading h2 para poder incrustarlo en un layout; la página anfitriona determina su h1 y su código HTTP. `destroy()` detiene la entrada y devuelve los nodos y atributos originales.
