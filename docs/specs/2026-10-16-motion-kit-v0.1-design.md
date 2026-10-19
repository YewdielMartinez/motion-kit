# motion-kit v0.1 — recetas de movimiento

## Objetivo

Ofrecer recetas de movimiento para HTML, Astro y React mediante `@yewdiel21/motion-kit`. Cada pieza documenta su marcado, configuración, controles y limpieza.

## Catálogo

- `spring-cards`: Tarjetas que entran con resorte y responden al movimiento del puntero.
- `curved-carousel`: Carrusel en arco con arrastre, inercia, snap, bucle, rueda y teclado.
- `pile`: Pila de tarjetas giradas que crece al entrar en pantalla.
- `words`: Palabras o letras que crecen desde la base con entrada escalonada.
- `flow`: Entrada escalonada con desplazamiento, desenfoque y opacidad.
- `pop`: Aparición de un elemento mediante escala y rebote.
- `fit-text`: Texto de una línea que se ajusta al ancho de su contenedor.
- `stretch-footer`: Footer que aparece detrás de la página y estira su título con el scroll.
- `radial-menu`: Menú con opciones que se despliegan en arco alrededor de un botón.
- `pill`: Botón píldora y enlaces con respuesta de escala al interactuar.

## Contrato

`createX(root, options) → { destroy, …controls }`. Una raíz ausente devuelve una instancia inerte. La importación no accede a APIs del navegador. `destroy()` cancela listeners, observers y animaciones y restaura el DOM. Las piezas decorativas respetan movimiento reducido.

```ts
import { createCurvedCarousel } from '@yewdiel21/motion-kit';
import '@yewdiel21/motion-kit/css';

const carousel = createCurvedCarousel(root);
carousel.next();
carousel.destroy();
```

## Entradas

- `.`: factories, funciones de movimiento, curvas y tiempos.
- `/auto`: `data-mk` y `autoInit()`.
- `/react`: hooks sobre refs con creación y desmontaje automáticos.
- `/css`: tokens, estados y estilos.

## Arquitectura

`core/` comparte GSAP, ticker, puntero, visibilidad y limpieza. `recipes/<nombre>/` reúne factory, CSS opcional y README. `registry.json` alimenta el CLI y el catálogo del playground.

El carrusel ofrece rueda, arrastre, inercia, snap y teclado. Las recetas de entrada mantienen el contenido accesible cuando el movimiento se reduce o JavaScript no se inicializa.

## Verificación

Tests de contratos e interacción, typecheck, build, copia mediante CLI y ejemplos vanilla/React. Opciones completas en los READMEs de `src/recipes/`.
