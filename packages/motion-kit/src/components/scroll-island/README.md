# scroll-island

Una barra fina que se transforma en una píldora con el porcentaje y la sección actual al acercar el puntero al borde derecho. Arrastra la píldora o pulsa su carril para desplazarte.

## React

```tsx
import '@yewdiel21/motion-kit/css';
import { ScrollIsland } from '@yewdiel21/motion-kit/react';

<ScrollIsland persistent style={{ height: 360, overflow: 'auto' }}
  tabIndex={0} role="region" aria-label="Guía de diseño">
  <section style={{ minHeight: 400 }}><h3>Introducción</h3>Contenido…</section>
  <section style={{ minHeight: 400 }}><h3>Detalles</h3>Contenido…</section>
</ScrollIsland>
```

**El contenedor debe tener altura limitada, overflow y contenido suficiente para desplazarse.** Si todo cabe, la barra se oculta. `persistent` deja visible la barra fina mientras está en reposo; por defecto aparece al desplazarse y desaparece después.

## HTML / Astro

```html
<mk-scroll-island persistent style="display:block;height:360px;overflow:auto"
  tabindex="0" role="region" aria-label="Guía">
  <section style="min-height:400px"><h3>Introducción</h3>Contenido…</section>
  <section style="min-height:400px"><h3>Detalles</h3>Contenido…</section>
</mk-scroll-island>
<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-scroll-island']);
</script>
```

## Opciones

- `page`: sigue el scroll de la página en vez del contenedor. En React `<ScrollIsland page />` no dibuja contenedor propio.
- `sections`: selector de encabezados, `h2, h3` por defecto; `false` omite el nombre de sección en la factory/React.
- `reach`: distancia del borde que activa la píldora, 56 px.
- `idle`: demora para ocultarse, 900 ms.
- `persistent`: mantiene la barra fina visible, false por defecto.
- `onSection(section)`: cambio de sección, también `mk:section` con `detail.section`.
- Factory `createScrollIsland(root, options)`; instancia `refresh()` y `destroy()`.

El overlay decorativo usa `aria-hidden`; el contenido mantiene su desplazamiento nativo por teclado y tacto. Dale `tabindex="0"` y un nombre al panel. Respeta movimiento reducido, se adapta al tamaño del contenedor y elimina el overlay al desmontarse.
