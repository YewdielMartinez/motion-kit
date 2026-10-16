# pill

Botón píldora con escala elástica al pasar (1.05 + sombra) y al pulsar (.95), y `.mk-stretch` para enlaces que se estiran al pasar.

Origen: spencergabor.com — Button.vue.

## Vanilla / Astro

```html
<button class="mk-pill">Enviar mensaje</button>
<a class="mk-stretch" href="#">GitHub</a>
```

Solo CSS: importa `@yewdielmartinez/motion-kit/css`.

## React

```tsx
<button className="mk-pill">Enviar</button>
```

## Controles

— (solo CSS)

## CSS

Colores con `--mk-pill-bg` y `--mk-pill-fg`.

Con `prefers-reduced-motion: reduce` la receta deja el contenido en su estado final, sin animar.
