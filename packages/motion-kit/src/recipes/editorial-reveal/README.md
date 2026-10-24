# editorial-reveal

Composición de títulos enmascarados, tarjetas, CTA con flecha duplicada, cursor decorativo y grupos de contacto escalonados. Referencia conductual: CoMinVi. Reutiliza `mask-text`, `cascade`, `parallax` y `contrast` sin copiar assets ni código de la referencia.

```html
<section class="mk-editorial-reveal" data-mk="editorial-reveal">
  <header data-mk-editorial-header>Estudio</header>
  <section data-mk-tone="light">
    <h1 data-mk-editorial-title>Un nuevo punto de vista.</h1>
    <a href="/story" data-mk-editorial-card>
      <img data-mk-editorial-card-image src="/your-image.webp" alt="Paisaje">
      <h2>Explorar la historia</h2>
    </a>
    <a href="/story" data-mk-editorial-button><span data-mk-editorial-button-content>Leer</span></a>
  </section>
  <div data-mk-editorial-group>
    <h2 data-mk-cascade="rise">Conversemos</h2>
    <label data-mk-cascade="fade">Correo <input type="email"></label>
  </div>
  <span data-mk-editorial-cursor hidden>Leer ↗</span>
</section>
```

```ts
import { createEditorialReveal } from '@yewdiel21/motion-kit';
import { useEditorialReveal } from '@yewdiel21/motion-kit/react';
const motion = createEditorialReveal(root, { trigger: 'manual' });
motion.play(); motion.reset(); motion.destroy();
```

Opciones: `trigger` (`scroll` por defecto, `load`, `manual`), `duration` 1.2 s, `stagger` .03 s, `y` 110 %, `ease` curva `(0.6,0,0,1)`, `hoverDuration` .5 s, `buttonShift` 2.25 em, `imageScale` 1.04 y `parallax` true. Los grupos mantienen el easing `expo.out` de `cascade`; la curva de referencia se aplica a títulos, CTA e imágenes. La entrada se reproduce una vez. `reset()` permite repetirla manualmente.

Marca un marco opcional con `[data-mk-editorial-image]` y su hijo con `[data-mk-parallax-target]` para un parallax de intensidad .25. El header observa únicamente las secciones de su propia instancia. El estado de tarjeta se activa tanto con puntero como con foco; el cursor es decorativo, se oculta en touch y con movimiento reducido, y nunca sustituye al cursor del sistema. Sin JavaScript el contenido sigue visible.

Con movimiento reducido el título queda entero, las entradas no ocultan campos y las interacciones conservan sus estados sin desplazamiento. `destroy()` es idempotente y restaura atributos/estilos propios y los helpers. El formulario, navegación y assets son responsabilidad de quien compone el contenido.
