# contrast

La cabecera cambia de tono según la sección que tiene debajo: las secciones dicen si son claras u oscuras (`data-mk-tone="light"` / `"dark"`) y la que cruza el 10 % superior de la pantalla escribe su tono en la cabecera (`data-mk-on`). Tu CSS decide los colores.

Origen: Siena Film Foundation, logo que pasa a negro sobre secciones claras (`rootMargin: 0% 0% -90% 0%`).

## HTML / Astro

```html
<header data-mk="contrast" class="site-header">…</header>
<section data-mk-tone="dark">…</section>
<section data-mk-tone="light">…</section>

<style>
  .site-header { color: white; transition: color 0.3s; }
  .site-header[data-mk-on='light'] { color: black; }
</style>
```

## React

```tsx
const ref = useRef<HTMLElement>(null);
useContrast(ref);
```

## API

`createContrast(target, { sections, attribute })` → `{ tone, destroy }`. `sections` por defecto `[data-mk-tone]`; `attribute` por defecto `data-mk-on`.
