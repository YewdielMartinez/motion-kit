# marquee

Una banda infinita: el primer hijo (el grupo) se copia hasta llenar la banda más una vez y cada copia se desplaza su propio tamaño en bucle lineal, sin cortes. Velocidad: 2 s por elemento del grupo (cuenta hasta 14).

Origen: Siena Film Foundation, marquesina vertical de la página de película. Siena la usa en vertical; aquí el eje por defecto es horizontal (`axis: 'y'` para la de Siena).

## HTML / Astro

```html
<div data-mk="marquee" class="logos">
  <ul><li>Docaviv</li><li>Sundance</li><li>IDFA</li></ul>
</div>
<div data-mk="marquee" data-mk-axis="y" data-mk-reverse style="height: 300px">…</div>
```

Separa los elementos con `--mk-marquee-gap` o con margen dentro del grupo, no con `gap` en el contenedor.

## React

```tsx
const ref = useRef<HTMLDivElement>(null);
const marquee = useMarquee(ref, { axis: 'x', speed: 2 });
// marquee.current?.refresh() si cambia el contenido
```

## API

`createMarquee(root, { axis, speed, reverse })` → `{ refresh(), destroy }`. Variables: `--mk-marquee-duration` (la escribe el motor), `--mk-marquee-gap`.

## Accesibilidad

Las copias llevan `aria-hidden` e `inert`: lectores y teclado encuentran el grupo una sola vez. Con movimiento reducido no hay copias ni movimiento.
