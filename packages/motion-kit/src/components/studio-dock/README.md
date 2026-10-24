# studio-dock

Navegación de estudio que pasa de una píldora a un panel de tarjetas. Inspirada en el comportamiento público de Mubien; código y gráficos propios, sin sus fuentes, marcas o videos.

```html
<div class="mk-studio-dock" data-mk="studio-dock">
  <div class="mk-studio-dock__bar">
    <a href="/" class="mk-studio-dock__brand">ST</a>
    <span class="mk-studio-dock__label">Estudio</span>
    <button type="button" class="mk-studio-dock__toggle" data-mk-studio-toggle aria-label="Abrir navegación"><span aria-hidden="true">+</span></button>
  </div>
  <section class="mk-studio-dock__panel" data-mk-studio-panel hidden>
    <div data-mk-studio-view="menu">
      <div class="mk-studio-dock__grid">
        <a href="/work" class="mk-studio-dock__tile">Proyectos</a>
        <a href="/about" class="mk-studio-dock__tile">Estudio</a>
      </div>
      <button type="button" data-mk-studio-slide>Contacto</button>
    </div>
    <div data-mk-studio-view="contact" hidden>
      <h2>Conversemos</h2><a href="mailto:hello@example.com">hello@example.com</a>
      <button type="button" data-mk-studio-to="menu">Volver</button>
    </div>
  </section>
</div>
```

```ts
import { createStudioDock } from '@yewdiel21/motion-kit';
import { useStudioDock, StudioDock } from '@yewdiel21/motion-kit/react';
import '@yewdiel21/motion-kit/css';
const dock = createStudioDock(root, { duration: 1.3, ease: 'back.out(0.52)' });
dock.open('contact'); dock.selectPage(1); dock.close(); dock.destroy();
```

`StudioDock` es un shell React con los mismos slots y `instanceRef`; `useStudioDock(ref, options, deps)` permite usar tu markup. Web component: `defineStudioDock()` registra `<mk-studio-dock>`. El evento `mk:studio-dock` y `onChange` entregan `{ open, view, page }`.

Slots opcionales: `[data-mk-studio-to="menu|contact|reel"]`, `[data-mk-studio-close]`, `[data-mk-studio-pages]`, `[data-mk-studio-page]`, botones `[data-mk-studio-page-to="0"]` y `<time data-mk-studio-timezone="America/Mazatlan">`. Las páginas se ocultan con `hidden`; el paginado tiene flechas izquierda/derecha y botones numerados. Los relojes usan `Intl` y actualizan cada minuto; no consultan ningún servidor.

El botón de contacto funciona con clic, Enter y Espacio. Dentro de `.mk-studio-dock__slide-track` también acepta arrastre y abre al superar 70 % del recorrido. Las vistas reciben foco, Escape cierra, clic fuera cierra sin robar foco al destino y el cierre explícito devuelve el foco anterior. `trapFocus` y `focusOnOpen` son `true` por defecto y se pueden desactivar. El panel es un diálogo contenido, sin bloqueo del body ni cambios en otros componentes. `aria-expanded` refleja el estado y el panel cerrado queda fuera del árbol de accesibilidad.

El panel se revela/colapsa por `clip-path` y desplazamiento de 16 px; duración configurable de 1.3 s, rebote `.52`. Con movimiento reducido se salta el recorrido. `destroy()` es idempotente: revierte estilos/atributos, listeners, temporizadores y animaciones. Los videos aportados por el consumidor se pausan al salir de su vista. No se envía ningún formulario desde este motor.

Por defecto permanece dentro del layout. Usa `.mk-studio-dock--fixed` o `<StudioDock fixed>` para fijarlo abajo de la ventana. Al abrirse, el panel mide el espacio que queda en la ventana: su alto se limita a ese hueco (con scroll interno) y, si arriba no cabe y abajo hay más sitio, se abre bajo la barra (`data-mk-studio-below`). `--mk-studio-dock-offset` (76 px) es la distancia del panel al borde del dock. Variables de color: `--mk-surface`, `--mk-surface-2`, `--mk-accent`, `--mk-on-accent`, `--mk-outline-soft`.
