# stretch-footer

Footer fijo detrás de la página que aparece al final del scroll; su título gigante se estira de 0 a 1 en vertical siguiendo el scroll suavizado.

Origen: spencergabor.com — Footer.vue.

## Vanilla / Astro

```html
<main style="position:relative; z-index:1; background:#fff">…</main>
<div data-mk-phantom aria-hidden="true"></div>
<footer data-mk="stretch-footer">
  <p data-mk-footer-title data-mk="fit-text">Contacto</p>
  <ul>…enlaces…</ul>
</footer>
```

Con `autoInit()` (de `@yewdielmartinez/motion-kit/auto`) las opciones van como `data-mk-<opción>` en kebab-case. Sin `autoInit`: `createStretchFooter(el, opciones)`.

## React

```tsx
const footer = useRef<HTMLElement>(null);
const phantom = useRef<HTMLDivElement>(null);
useStretchFooter(footer, { phantomRef: phantom });
```

## Opciones

| Opción | Por defecto | Qué hace |
|---|---|---|
| `phantom` | `'[data-mk-phantom]'` | Espaciador al final del flujo (100dvh) |
| `title` | `'[data-mk-footer-title]'` | Título que se estira |
| `lambda` | `.9` | Suavizado del scroll |

## Controles

`destroy()`

## CSS

El contenido de la página debe quedar encima: `main { position: relative; z-index: 1; background: … }`.

Con `prefers-reduced-motion: reduce` la receta deja el contenido en su estado final, sin animar.
