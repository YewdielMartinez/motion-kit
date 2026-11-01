# add-to-cart

El producto se empaca en una caja y vuela hasta un carrito; al llegar, el contador cambia y el carrito responde con un pulso. Cada clic tiene su propio vuelo. Con movimiento reducido, el contador se actualiza al instante.

## React

```tsx
import '@yewdiel21/motion-kit/css';
import { AddToCart } from '@yewdiel21/motion-kit/react';

<div id="my-cart">Carrito <span data-mk-cart-count>0</span></div>
<article data-mk-cart-item>
  <img src="/product.webp" alt="Producto" data-mk-cart-image />
  <AddToCart target="#my-cart" onLand={count => console.log(count)}>
    <button type="button">Agregar al carrito</button>
  </AddToCart>
</article>
```

**El botón es obligatorio.** Para ver el recorrido necesitas un destino visible y una imagen. Usa un destino único por demo o carrito para no mezclar instancias. El componente anima la interfaz; la aplicación gestiona el carrito y el inventario reales.

## HTML / Astro

```html
<div id="my-cart">Carrito <span data-mk-cart-count>0</span></div>
<article data-mk-cart-item>
  <img src="/product.webp" alt="Producto" data-mk-cart-image>
  <mk-add-to-cart target="#my-cart"><button type="button">Agregar</button></mk-add-to-cart>
</article>
<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-add-to-cart']);
</script>
```

En vanilla puedes llamar a `createAddToCart(root, options)`. `destroy()` limpia los vuelos y listeners.

## Opciones y eventos

- `target`: HTMLElement o selector del carrito; por defecto busca `[data-mk-cart-target]` visible.
- `image`: HTMLElement o selector; por defecto `[data-mk-cart-image]` dentro del producto.
- `quantity`: unidades por clic, 1 por defecto.
- `count`: contador inicial; en React también sincroniza cambios posteriores.
- `label`: anuncio al llegar, por defecto “Añadido al carrito”.
- `onAdd(count)`: al pulsar; `onLand(count)`: al terminar el vuelo.
- Eventos DOM: `mk:add` y `mk:land`, con `detail.count`.
- Instancia: `add()`, `setCount(count)`, `count`, `destroy()`; React expone `instanceRef`.

El estado final se anuncia con `role="status"`. Usa un botón nativo con nombre accesible. Los vuelos son decorativos, no capturan el puntero y se eliminan al desmontar.
