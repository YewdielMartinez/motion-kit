# scroll-dock

La navegación rápida de DOVV Studio: una cápsula invertida fija abajo y al centro. Aparece cuando el scroll pasa de 0.6 alturas de ventana y se esconde cuando el footer llega a 40 px del borde inferior. Sube desde `translateY(140%)` en 0.6 s `cubic-bezier(.32,1.25,.5,1)`, un resorte con un poco de rebote, y su opacidad cambia en 0.3 s.

## Vanilla / Astro

```html
<nav class="mk-scroll-dock" data-mk="scroll-dock" data-mk-hide-when="footer" aria-label="Navegación rápida">
  <a href="#proyectos">Proyectos</a>
  <a href="#proceso">Cómo trabajamos</a>
  <a href="#precios">Precios</a>
  <a href="#contacto">Contacto</a>
</nav>
```

Con `autoInit()` las opciones van como `data-mk-<opción>` (`data-mk-threshold`, `data-mk-hide-when`, `data-mk-hide-offset`). Sin `autoInit`: `createScrollDock(el, opciones)`, que devuelve `visible`, `update()` y `destroy()`. Cada cambio emite `mk:change` con `{ visible }`.

## React

```tsx
const ref = useRef<HTMLElement>(null);
useScrollDock(ref, { hideWhen: 'footer' });
return <nav ref={ref} className="mk-scroll-dock" aria-label="Navegación rápida">…</nav>;
```

## Opciones

| Opción | Por defecto | Qué hace |
|---|---|---|
| `threshold` | `0.6` | Scroll mínimo, en alturas de ventana |
| `hideWhen` | — | Elemento o selector que la esconde al llegar abajo |
| `hideOffset` | `40` | px antes del borde inferior |
| `scroller` | `window` | Contenedor con scroll propio (elemento o selector, buscado desde la cápsula hacia arriba) |
| `onChange(visible)` | — | Al aparecer o esconderse |

Dentro de un contenedor con scroll propio, añade `.mk-scroll-dock--sticky` y pasa `scroller`. Así queda pegada al borde inferior del contenedor en vez de al de la ventana. Ponla como último hijo del contenido. No ocupa sitio: se superpone a la última sección, como la versión fija, así que no deja una franja vacía al final.

## Variables CSS

`--mk-scroll-dock-bottom` (24 px) y `--mk-scroll-dock-height` (58 px, 64 px en móvil; sólo la usa `--sticky`; cámbiala si cambias el alto de los botones).

En pantallas de 680 px o menos los botones pasan a pestañas (icono sobre etiqueta, 11 px), así caben cuatro o cinco en un teléfono. Si aun así no caben, la cápsula se desplaza por dentro y nunca desborda la página.

## Accesibilidad

Los enlaces siguen en el orden de tabulación. Si reciben foco con la cápsula escondida, `:focus-within` la muestra. Con movimiento reducido sólo cambia la opacidad.
