# curved-carousel

Carrusel en arco: se arrastra con inercia (fricción .85), se centra solo en la slide más cercana, da la vuelta infinita y responde a la rueda horizontal, las flechas y el foco.

Origen: spencergabor.com — Carousel.global.vue.

## Vanilla / Astro

```html
<div data-mk="curved-carousel" tabindex="0" aria-roledescription="carousel" aria-label="Proyectos">
  <button data-mk-slide>
    <span class="mk-carousel__media"><img src="a.jpg" alt=""></span>
    <span class="mk-carousel__title">Proyecto A</span>
  </button>
  …
</div>
<script>el.addEventListener('mk:select', (e) => open(e.detail.index))</script>
```

Con `autoInit()` (de `@yewdielmartinez/motion-kit/auto`) las opciones van como `data-mk-<opción>` en kebab-case. Sin `autoInit`: `createCurvedCarousel(el, opciones)`.

## React

```tsx
const ref = useRef<HTMLDivElement>(null);
const carousel = useCurvedCarousel(ref, { onSelect: (i) => setOpen(i) });
// carousel.current?.next()
```

## Opciones

| Opción | Por defecto | Qué hace |
|---|---|---|
| `slideSelector` | `'[data-mk-slide]'` | Slides dentro del root |
| `friction` | `.85` | Decaimiento por frame de la velocidad |
| `throwBoost` | `2` | Multiplicador de la velocidad al soltar |
| `wheel` | `.2` | Factor de la rueda horizontal |
| `tapDistance` | `6` | px por debajo de los cuales es un clic |
| `startIndex` | `0` | Slide centrada al inicio |
| `onSelect(index, slide)` | — | Clic/Enter en una slide (en `autoInit`: evento `mk:select`) |

## Controles

`next()`, `prev()`, `goTo(i)`, `index`, `destroy()`

## CSS

Mientras corre, el root lleva `data-mk-carousel` y las slides se posicionan en absoluto con `--mk-x` y giran según `--mk-t` (distancia al centro). Sin JS el root conserva tu estilo (por ejemplo, una fila con scroll). Ajusta `--mk-slide-w`, `--mk-gap` y `--mk-carousel-h` en el root.

Con `prefers-reduced-motion: reduce` la receta deja el contenido en su estado final, sin animar.
