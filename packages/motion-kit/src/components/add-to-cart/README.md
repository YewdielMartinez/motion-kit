# add-to-cart

El producto se empaca en una caja y vuela hasta un carrito; al llegar, el contador cambia y el carrito responde con un pulso. Cada clic tiene su propio vuelo. Con `variant="dot"` la versión es más sencilla: un círculo nace donde pulsaste (del centro del botón con el teclado) y vuela en arco al carrito en medio segundo, estirándose a lo largo del camino. Con movimiento reducido, el contador se actualiza al instante.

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
- `variant`: `box` (por defecto) o `dot`. Atributo `variant`, prop de React `variant`; cambia en vivo sin reconstruir (`setVariant()`), los vuelos en el aire terminan como empezaron.
- `dot`: con `variant="dot"`, `plain` (por defecto) o `image` (la foto del producto dentro del círculo; sin foto, liso). Atributo `dot`, `setDot()`.
- `quantity`: unidades por clic, 1 por defecto.
- `count`: contador inicial; en React también sincroniza cambios posteriores.
- `label`: anuncio al llegar, por defecto “Añadido al carrito”.
- `onAdd(count)`: al pulsar; `onLand(count)`: al terminar el vuelo.
- Eventos DOM: `mk:add` y `mk:land`, con `detail.count`.
- Instancia: `add()`, `setCount(count)`, `setVariant(variant)`, `setDot(dot)`, `count`, `variant`, `destroy()`; React expone `instanceRef`.

El estado final se anuncia con `role="status"`. Usa un botón nativo con nombre accesible. Los vuelos son decorativos, no capturan el puntero y se eliminan al desmontar.

```html
<mk-add-to-cart target="#my-cart" variant="dot"><button type="button">Agregar</button></mk-add-to-cart>
```

## Personalización

El vuelo vive en `<body>`; el motor copia estas variables desde la raíz del componente en el momento del clic, así que funcionan puestas en el componente, en un ancestro o en `:root`.

| Variable | Por defecto | Qué cambia |
| --- | --- | --- |
| `--mk-cart-dot-size` | `28px` (`44px` con `dot="image"`) | Diámetro del círculo |
| `--mk-cart-dot-bg` | `var(--mk-accent)` | Color del círculo (y del borde con foto) |
| `--mk-cart-dot-shadow` | `0 6px 14px rgb(0 0 0 / 0.28)` | Sombra del círculo |
| `--mk-cart-dot-duration` | `.5s` | Duración del vuelo del círculo (el motor la lee; acepta `s` o `ms`) |
| `--mk-cart-box` | `#c99a62` | Frente de la caja |
| `--mk-cart-box-shade` | `#b0824d` | Solapas y fondo del degradado de la caja |
| `--mk-cart-tape` | `var(--mk-accent)` | Cinta de la caja |
| `--mk-cart-box-duration` | `.62s` | Duración del vuelo de la caja (el empaque dura aparte) |
