# island

Una isla de cristal esmerilado fija arriba y centrada que crece hasta ser un panel: la fila del contenido pasa de `0fr` a `1fr` (0.6 s `cubic-bezier(.625,.05,0,1)`, 0.125 s después), el radio pasa de 3em a 2em, la página de detrás se oscurece a .4 (0.7 s, 0.1 s después) y las filas del panel suben 3em desde 0.15 s, 25 ms una tras otra. Varios botones comparten la isla: el mismo cierra, otro cambia directamente a su panel. Escape, el fondo, un enlace del panel y hacer scroll después de una rueda o un toque la cierran. Al cargar cae desde −300 % en 1.8 s. En las tarjetas, pasar sobre una baja las demás al 20 % y su imagen crece a 1.04.

Origen: iyo.ai, navbar de la home (`nav`/`d3`): cristal `blur(20px)` sobre `#38383899` con gradiente `141deg #a9c2f214 → #62718c24`, ancho 23.5rem (28rem desde 1920 px; a lo ancho con 1rem / 5vw de margen en móvil), botones de 2.5rem. iyo da solo la duración de la entrada, así que se usa la curva por defecto de GSAP (`power1.out`). El icono de nueve puntos es estático, como en iyo.

## HTML / Astro

```html
<mk-island aria-label="Principal">
  <button type="button" class="mk-island__backdrop" data-mk-island-close tabindex="-1" aria-label="Cerrar"></button>
  <div class="mk-island__shell">
    <div class="mk-island__glass" aria-hidden="true"></div>
    <div class="mk-island__header">
      <a href="/" class="mk-island__brand">Marca</a>
      <div class="mk-island__actions">
        <a href="#producto" class="mk-island__cta">Explorar</a>
        <button type="button" class="mk-island__button" data-mk-island-toggle="menu" aria-label="Menú">
          <span class="mk-island__dots" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
        </button>
        <span class="mk-island__separator" aria-hidden="true"></span>
        <button type="button" class="mk-island__button mk-island__button--light" data-mk-island-toggle="cart" aria-label="Carrito">
          …
        </button>
      </div>
    </div>
    <div class="mk-island__content">
      <div>
        <section class="mk-island__panel" data-mk-island-panel="menu" aria-label="Productos">
          <div class="mk-island__row" data-mk-island-item>
            <a class="mk-island-card" href="/uno">Uno <span class="mk-island-card__visual" aria-hidden="true"></span></a>
            <a class="mk-island-card" href="/dos" aria-current="page">Dos</a>
          </div>
          <div class="mk-island__foot" data-mk-island-item><span>Estudio</span><span>2026</span></div>
        </section>
        <section class="mk-island__panel" data-mk-island-panel="cart" aria-label="Carrito">
          <p data-mk-island-item>Vacío</p>
        </section>
      </div>
    </div>
  </div>
</mk-island>
<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-island']);
</script>
```

Con la clase `mk-island` sirve cualquier etiqueta (`<nav class="mk-island">` + `createIsland(nav)`). `mk-island--contained` la deja (con su fondo) dentro de un padre posicionado en vez de fija sobre la página.

## React

```tsx
<Island
  brand={<a href="/">Marca</a>}
  cta={{ href: '#producto', label: 'Explorar' }}
  panels={[
    {
      name: 'menu',
      label: 'Menú',
      content: (
        <div className="mk-island__row" data-mk-island-item>
          …
        </div>
      ),
    },
    { name: 'cart', label: 'Carrito', light: true, icon: <CartIcon />, content: <p data-mk-island-item>Vacío</p> },
  ]}
  onChange={(active) => console.log(active)}
/>
```

## Opciones

| Opción            | Atributo                   | Por defecto | Qué hace                                                   |
| ----------------- | -------------------------- | ----------- | ---------------------------------------------------------- |
| `entrance`        | `entrance="false\|manual"` | `true`      | Caer desde −300 % al cargar; `'manual'` espera a `ready()` |
| `closeOnScroll`   | `close-on-scroll`          | `true`      | Cerrar al moverse la página tras una rueda o un toque      |
| `closeOnNavigate` | `close-on-navigate`        | `true`      | Cerrar al seguir un enlace del panel                       |
| `focusOnOpen`     | `focus-on-open`            | `true`      | Enfocar el primer control del panel (150 ms)               |
| `onChange`        | evento `mk:island`         | —           | Panel abierto o `null`                                     |

API: `createIsland(root, options)` → `{ open(name), close(), toggle(name), ready(), active, destroy }`.

## Variables CSS

`--mk-island-width`, `--mk-island-top`, `--mk-island-fg`, `--mk-island-glass`, `--mk-island-tint`, `--mk-island-blur`, `--mk-island-button(-active)`, `--mk-island-button-light(-active)`, `--mk-island-line`, `--mk-ease-island`, `--mk-ease-island-radius`, `--mk-ease-island-veil`. Filas del panel: `--mk-island-delay` (la escribe el motor).

## Accesibilidad

Navegación no modal: no atrapa el foco ni bloquea el scroll. Los botones llevan `aria-expanded` y `aria-controls`; los paneles cerrados `inert` y `aria-hidden`; el CTA queda `inert` mientras hay un panel abierto. Escape y el fondo devuelven el foco al botón. La tarjeta de la página actual (`aria-current="page"`) queda al 20 % y sin puntero. Con movimiento reducido no hay entrada ni transiciones.
