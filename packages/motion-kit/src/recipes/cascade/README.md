# cascade

Un bloque que entra pieza a pieza: rayas que crecen desde un lado (alternando izquierda y derecha), textos que aparecen y líneas que suben desde su recorte. 1.2 s `expo.out`, 30 ms entre piezas, cuando el 30 % del bloque se ve (o el 30 % de la pantalla si el bloque es más alto). Al salir de la pantalla todo vuelve a su estado inicial, así que entra de nuevo al volver (salvo `once`), como el `isOut` de Siena.

Origen: Siena Film Foundation, grupos `[data-a]` (`line`, `alpha`, `item`); el `fade` es también el `alpha` de OFFFICE.

## HTML / Astro

```html
<section data-mk="cascade" data-mk-delay="0.2">
  <hr data-mk-cascade="rule">
  <p data-mk-cascade="fade">Director</p>
  <span style="overflow: hidden; display: block"><span data-mk-cascade="rise" style="display: block">Limor Pinhasov</span></span>
  <hr data-mk-cascade="rule">
</section>
```

Los `rise` necesitan un padre que recorte (`overflow: hidden`).

## React

```tsx
const ref = useRef<HTMLElement>(null);
useCascade(ref, { once: true });
```

## API

`createCascade(root, { delay, duration, step, once, trigger })` → `{ play(), reset(), destroy }`. `delay` también se lee de `data-mk-delay`. `reset()` devuelve todas las piezas a su estado inicial.

## Accesibilidad

Solo transforma y hace aparecer contenido que ya está en el DOM. Con movimiento reducido todo queda visible.
