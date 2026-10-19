# motion-kit v0.1 — Recetas de movimiento

Estado: implementación integrada. Diseño: [2026-10-16-motion-kit-v0.1-design.md](../specs/2026-10-16-motion-kit-v0.1-design.md).

## Componentes

| Nombre | Función |
|---|---|
| `spring-cards` | Tarjetas que entran con resorte y responden al movimiento del puntero. |
| `curved-carousel` | Carrusel en arco con arrastre, inercia, snap, bucle, rueda y teclado. |
| `pile` | Pila de tarjetas giradas que crece al entrar en pantalla. |
| `words` | Palabras o letras que crecen desde la base con entrada escalonada. |
| `flow` | Entrada escalonada con desplazamiento, desenfoque y opacidad. |
| `pop` | Aparición de un elemento mediante escala y rebote. |
| `fit-text` | Texto de una línea que se ajusta al ancho de su contenedor. |
| `stretch-footer` | Footer que aparece detrás de la página y estira su título con el scroll. |
| `radial-menu` | Menú con opciones que se despliegan en arco alrededor de un botón. |
| `pill` | Botón píldora y enlaces con respuesta de escala al interactuar. |

## Implementación

- [x] Núcleo compartido de GSAP, puntero, seguimiento de visibilidad, matemáticas y limpieza de recursos.
- [x] Factories `createX(root, options)` con `destroy()` idempotente; `pill` utiliza únicamente CSS.
- [x] Entrada `/auto` para `data-mk`, hooks en `/react`, registro CLI y estilos.
- [x] Playground con ejemplos vanilla y React, incluyendo navegación del carrusel y menú radial.

## Criterios comunes

- SSR seguro al importar y limpieza idempotente con `destroy()`.
- Movimiento reducido, foco y teclado según la interacción del componente.
- Opciones y controles documentados en el README de cada pieza.
- Ejemplos vanilla y React en el playground.

## Verificación

`pnpm typecheck`, `pnpm build`, `pnpm test` y `pnpm --filter playground build`. Para interacción y render: `pnpm verify:versions` después de construir el paquete y el playground.
