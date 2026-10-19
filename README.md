# motion-kit

La línea de movimiento y diseño de Stepbro (Tasks, Money) y spencergabor.com en un paquete para **Astro/HTML** y **React/Next.js**. Paquete público en npm: `@yewdiel21/motion-kit`.

| Capa | Import | Qué trae |
|---|---|---|
| Núcleo y funciones de movimiento | `@yewdiel21/motion-kit` | curvas (`EASE`), tiempos (`TIMING`), `flowIn`/`flowOut`, `stepChange`, `revealFrom`, `slideIndicator`, `countTo`, `captureLayout`/`reflowLayout`, `enterMessages`, canales de resorte… |
| Recetas | `.` + `/auto` + `/react` | `createX(root, opciones)`, `data-mk="x"` + `autoInit()`, `useX(ref)` |
| Componentes | motor en `.`, `<mk-x>` en `/elements`, `<X>` en `/react` | markup y estilos propios: `dialog`, `menu`, `toast`, `theme-picker`, `chat`, `chat-background`, `nav`, `steps`, `cursor`, `island` |
| WebGL opcional | `@yewdiel21/motion-kit/gl` (+ `useParticleHero` en `/react`) | `createParticleHero`: partículas en GPU con fallback Canvas2D |
| Efectos | `/css/effects` (dentro de `/css`) + `.` / `/react` | utilidades de animación de Stepbro, frost, flotación, grano, confeti; `animate()`, `leave()`, `<Frost />` |
| Línea de diseño | `/css`, `/css/themes`, `/css/fonts`, `/theme`, `/theme/generate` | tokens, 19 temas claro/oscuro, controles CSS, generador de temas |

## Recetas

| Receta | Qué hace | Desde |
|---|---|---|
| `card-dock` | Dock de tarjetas de cristal apiladas que se despliegan al pasar, enfocar o tocar (iyo.ai) | 0.7 |
| `snap-strip` | Tira de tarjetas con scroll-snap que avanza sola cada 5 s (iyo.ai) | 0.7 |
| `fill-text` | Las letras se rellenan del 20 % al 100 % con el scroll (iyo.ai) | 0.7 |
| `particle-hero` | Nube de partículas en GPU sobre patrones de Chladni que dibuja palabras (iyo.ai, `/gl`) | 0.7 |
| `mask-text` | El texto sube desde su máscara por líneas, palabras o letras al entrar en pantalla (OFFFICE) | 0.6 |
| `cascade` | Rayas, textos y líneas que entran uno tras otro (Siena) | 0.6 |
| `text-roll` | Título cuyas letras giran como una tragaperras (Siena) | 0.6 |
| `letters` | Letras que rebotan al pasar o parpadean en pastel (Dousan) | 0.6 |
| `parallax` | La foto viaja y escala dentro de su marco (Siena) | 0.6 |
| `depth-grid` | Las fotos de un grid llegan desde el fondo con el scroll (Siena) | 0.6 |
| `frame-zoom` | El marco se cierra como una ventana y la imagen crece dentro (Siena) | 0.6 |
| `contrast` | La cabecera cambia de tono según la sección de debajo (Siena) | 0.6 |
| `marquee` | Banda infinita sin cortes (Siena) | 0.6 |
| `sortable` | Arrastrar para reordenar listas y kanban: copia flotante que se inclina, los demás hacen sitio, auto-scroll, teclado | 0.4 |
| `tabs` | El indicador se desliza a la pestaña elegida (curva signature) | 0.2 |
| `counter` | Un número cuenta hasta su valor desde el que muestra | 0.2 |
| `details` | Los `<details>` crecen hasta su contenido y lo funden | 0.2 |
| `reveal` | Un velo se abre como onda desde el botón que lo abre | 0.2 |
| `reflow` | Los elementos de una lista viajan con resorte a su nuevo lugar | 0.2 |
| `slot-text` | Las letras ruedan al cambiar el texto | 0.2 |
| `spring-cards` | Tarjetas en abanico con resorte que el cursor empuja | 0.1 |
| `curved-carousel` | Carrusel en arco: arrastre con inercia, snap, bucle, rueda y teclado | 0.1 |
| `pile` | Proyecto como pila de capas giradas que escala al entrar | 0.1 |
| `words` | Palabras o letras que crecen desde la base con rebote | 0.1 |
| `flow` | Hijos que caen desenfocados con escalonado (flowIn) | 0.1 |
| `pop` | Un elemento entra escalando con rebote | 0.1 |
| `fit-text` | Una línea de texto que llena el ancho de su contenedor | 0.1 |
| `stretch-footer` | Footer fijo detrás de la página cuyo título se estira con el scroll | 0.1 |
| `radial-menu` | Botón redondo con opciones en arco | 0.1 |
| `pill` | Botón píldora y enlaces que se estiran (solo CSS) | 0.1 |

Cada una tiene README con markup, opciones y origen en [`packages/motion-kit/src/recipes/`](packages/motion-kit/src/recipes/).

## Componentes

| Componente | Qué hace | Desde |
|---|---|---|
| `dialog` | El botón se convierte en el diálogo y al cerrar vuelve a él (morph o líquido), o sube desde abajo como hoja (`sheet`, de Dousan); título compartido, auto-resize, arrastrar para cerrar, ventana flotante | 0.3 |
| `menu` | Panel translúcido que crece desde su botón; opciones en cascada, teclado | 0.3 |
| `toast` | Pila arriba de la pantalla: sale del botón, letras que suben, se abre al pasar el ratón, se desliza para quitar | 0.3 |
| `theme-picker` | Bolas de color que se vuelven cuadrado redondeado al elegir; aplica el tema | 0.2 |
| `chat` | Burbujas de cristal que crecen desde su lado con palabras que suben; «Pensando…» a los 500 ms que se transforma en la respuesta; composer que crece | 0.4 |
| `chat-background` | Dos manchas que orbitan con grano; el micrófono (o el estado ocupado) las acelera y agranda | 0.4 |
| `nav` | Navegación con 7 estilos de escritorio (Clásica, Bonita, Dock, Guapa, Tasks, Melon, Tunnel), barra de cristal en el móvil y cáscara de app | 0.4 |
| `cursor` | Chip de cristal que sigue al ratón sobre `data-mk-cursor` (Dousan) o círculo que sustituye al cursor en una zona (Siena) | 0.6 |
| `steps` | Onboarding: un paso a la vez, sus elementos salen y entran fluyendo, contador que rueda, fondo ocupado | 0.4 |
| `island` | Navbar flotante de cristal que crece hasta panel (filas de grid), oscurece la página y escalona sus filas; menú y carrito comparten la isla (iyo.ai) | 0.7 |

```html
<button class="mk-button" data-mk-open="crear">Crear</button>
<mk-dialog id="crear" heading="Crear proyecto">…</mk-dialog>
<mk-toaster></mk-toaster>
```

```tsx
<Dialog.Root><Dialog.Trigger>Crear</Dialog.Trigger><Dialog.Content>…</Dialog.Content></Dialog.Root>
<Toaster />  // y en cualquier sitio: toast('Guardado', { origin: boton })
```

Cada uno tiene README en [`packages/motion-kit/src/components/`](packages/motion-kit/src/components/).

## Efectos y controles (0.5)

| Pieza | Qué hace | Origen |
|---|---|---|
| `.mk-glass` | Cristal en una clase: blur, aro que gira al pasar, brillo que se inclina al presionar, sombra opcional | Dousan Miao |
| `.mk-burger` | Tres líneas que se pliegan en una X con `aria-expanded` | Siena |
| `.mk-button--roll` | Texto y flecha que ruedan; el botón se rellena | Siena |
| `.mk-anim-*` + `animate()` / `leave()` | Salidas, colapso, resaltado, sacudidas, aparición, barrido | Stepbro (Dousan: sacudida fuerte) |
| `.mk-loading`, `.mk-shimmer`, `.mk-text-gradient`, `.mk-text-rainbow` | Carga, brillo y texto con degradado | Stepbro |
| `.mk-frost` / `<Frost />` | Blur progresivo hacia un borde (5 capas) | Dousan |
| `.mk-float`, `.mk-grain` | Etiquetas que flotan; grano de película | Dousan; Siena (aproximación CSS) |
| `.mk-success` + `confetti()` | Marca de éxito con resorte y confeti | Dousan |
| `motionSpring()`, `springLinear()` | Resortes de Motion como ease de GSAP o `linear()` de CSS | Dousan |

## Línea de diseño

- **Color**: los 37 roles Material 3 (`--md-sys-color-*`) por tema y una capa semántica `--mk-*` (`--mk-bg`, `--mk-surface-1…5`, `--mk-text`, `--mk-accent`, `--mk-accent-soft`…) que usan controles y componentes.
- **Temas**: los 19 de Stepbro (10 visibles + 9 ocultos), claro y oscuro, en `<html data-mk-theme="neogreen" data-mk-mode="system">`. `setTheme`, `setMode`, preferencia guardada y script de `<head>` sin destello.
- **Generador**: cualquier color → los mismos 37 roles (`applyTheme('#ff6a3d')` o `npx @yewdiel21/motion-kit theme marca --seed "#ff6a3d"`).
- **Tipografía**: DM Sans, Geist Mono, Material Symbols Rounded; escala M3 con clases `.mk-type-*`.
- **Forma y espacio**: cápsulas (burbuja 32, diálogo 40, chat 48, dock 64), espaciado de 4 px, breakpoint 680 px.
- **Controles**: `.mk-button`, `.mk-field`, `.mk-switch`, `.mk-checkbox`, `.mk-chip`, `.mk-segmented`, `.mk-icon`, solo CSS.

Detalle en [`skills/motion-kit/reference/design.md`](packages/motion-kit/skills/motion-kit/reference/design.md) y la página `/design` del playground.

## Instalar

### Como paquete

```sh
npm i @yewdiel21/motion-kit gsap
```

La instalación pública no requiere token ni `.npmrc`. Si antes usabas GitHub Packages, elimina la antigua regla `@yewdielmartinez:registry=https://npm.pkg.github.com` del `.npmrc` del proyecto o usuario. El nombre en npm es `@yewdiel21/motion-kit`. React es un peer opcional; el generador de temas requiere además `npm i -D @material/material-color-utilities@^0.3.0`.

### Como código propio

```sh
npx @yewdiel21/motion-kit list
npx @yewdiel21/motion-kit add tabs slot-text theme-picker --react --elements --dir src/motion-kit
npx @yewdiel21/motion-kit add theme neogreen oled
npx @yewdiel21/motion-kit add controls
```

`add` copia lo pedido, lo que requiere, solo el núcleo que importa y la CSS base, con imports relativos: compila tal cual y a partir de ahí el código es tuyo. No sobrescribe sin `--force`.

## Usar

**Astro / HTML**

```astro
---
import '@yewdiel21/motion-kit/css';
import '@yewdiel21/motion-kit/css/themes';
import '@yewdiel21/motion-kit/css/fonts';
import { MK_HEAD_SCRIPT } from '@yewdiel21/motion-kit/auto';
import { MK_THEME_HEAD_SCRIPT } from '@yewdiel21/motion-kit/theme';
---
<head>
  <script is:inline set:html={MK_THEME_HEAD_SCRIPT} />
  <script is:inline set:html={MK_HEAD_SCRIPT} />
</head>
<body class="mk-app">
  <div class="mk-segmented" data-mk="tabs">
    <button data-mk-tab aria-selected="true">Día</button><button data-mk-tab>Semana</button>
    <span data-mk-indicator></span>
  </div>
  <mk-theme-picker></mk-theme-picker>
</body>

<script>
  import { autoInit } from '@yewdiel21/motion-kit/auto';
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  import { initTheme } from '@yewdiel21/motion-kit/theme';
  initTheme();
  autoInit();
  defineElements();
</script>
```

**React / Next.js**

```tsx
'use client';
import '@yewdiel21/motion-kit/css';
import '@yewdiel21/motion-kit/css/themes';
import { ThemeProvider, ThemePicker, SlotText, AnimatedNumber, useTabs } from '@yewdiel21/motion-kit/react';

export function App() {
  const tabs = useRef<HTMLDivElement>(null);
  useTabs(tabs, { onSelect: (i) => setView(i) });
  return (
    <ThemeProvider defaultTheme="neogreen">
      <h1><SlotText text={title} /></h1>
      <AnimatedNumber value={total} />
      <div ref={tabs} className="mk-segmented" data-mk="tabs">…</div>
      <ThemePicker />
    </ThemeProvider>
  );
}
```

En Next, pon `MK_THEME_HEAD_SCRIPT` y `MK_HEAD_SCRIPT` en el `<head>` del layout (los exporta también `/react`). Mantén `data-mk` en el markup de las recetas: los estados iniciales de la CSS dependen de él y evitan el destello antes de hidratar.

## Agregar componentes

```sh
pnpm new component mi-componente
```

Crea el molde completo (motor, CSS, custom element, React, README), su test, las demos del playground, la entrada en `registry.json` y los exports. El CLI, la CSS, el playground y la skill lo recogen solos. Detalle en [`reference/components.md`](packages/motion-kit/skills/motion-kit/reference/components.md).

## Skill de Claude

```sh
npx @yewdiel21/motion-kit skill            # en .claude/skills/ del proyecto
npx @yewdiel21/motion-kit skill --global   # en ~/.claude/skills/
```

Después basta con pedir "pon el selector de tema de Stepbro en ajustes" o "tabs con indicador para los filtros": la skill conoce el markup, las opciones y las reglas.

## Desarrollo

```sh
pnpm install
pnpm build       # dist/ (ESM + tipos) y dist/index.css + dist/css/**
pnpm test        # vitest: núcleo, movimiento, recetas, temas, generador, elements, React, CLI, registry
pnpm typecheck
pnpm dev         # playground: cada entrada en vanilla y React lado a lado, selector de tema y modo, /design
pnpm screens     # capturas a 1440/390 px, con movimiento reducido y en oscuro
pnpm timings     # abre y cierra diálogo, menú y toast y compara los tiempos con los medidos en Stepbro
```

Los temas se importan del kit de replicación (fuera del repo) con `node packages/motion-kit/scripts/import-themes.mjs`.

## Publicar

Primera publicación pública: [`@yewdiel21/motion-kit@0.9.0`](https://www.npmjs.com/package/@yewdiel21/motion-kit). Para la siguiente publicación, incrementa primero la versión del paquete y usa el tarball de esa nueva versión; npm no permite reemplazar una versión publicada. Registro de la publicación en [docs/releases/2026-10-18-npm-0.9.0.md](docs/releases/2026-10-18-npm-0.9.0.md).

```sh
pnpm typecheck
pnpm build
pnpm test
pnpm run pack
npm login --registry=https://registry.npmjs.org/
npm publish ./release/yewdiel21-motion-kit-0.9.0.tgz --access public --registry=https://registry.npmjs.org/
```

`pnpm run pack` genera el tarball en `release/`; `prepack` construye ESM, tipos y CSS. Usa `run`: `pnpm pack` en la raíz es el comando nativo y empaquetaría el workspace privado. Publica el tarball revisado, usando la versión del nombre de archivo. La cuenta debe controlar el scope `@yewdiel21`. Para futuras versiones, actualiza la versión del paquete antes de generar el siguiente tarball.

El workflow `release.yml` publica en npm al subir un tag `v*`, comprobando que coincide con la versión. Usa [Trusted Publishing de npm](https://docs.npmjs.com/trusted-publishers/) con OIDC: después de la primera publicación, configura en los ajustes del paquete el usuario GitHub `YewdielMartinez`, repositorio `motion-kit`, workflow `release.yml` y permiso de publicación directa. No requiere `NPM_TOKEN` ni `GITHUB_TOKEN` para publicar. El workflow debe estar subido al repositorio antes de activarlo con un tag.

## Hoja de ruta

| Versión | Contenido implementado y disponible en el playground | Cierre |
|---|---|---|
| v0.7 | iyo.ai: `island`, `card-dock`, `snap-strip`, `fill-text`, `/gl` con `particle-hero`; correcciones de scroll de v0.6 | [Plan](docs/plans/2026-10-18-motion-kit-v0.7.md); commit/tag pendientes del usuario |
| v0.8 | Siena/Dousan: `ticket-menu`, `infinite-reel`, `repel-bento`, `rotator`, `drag-ruler`, `dock-pill` | [Plan](docs/plans/2026-10-18-motion-kit-v0.8.md); commit/tag pendientes del usuario |
| v0.9 | OFFFICE/Siena: `/gl` con `liquid-blend`, `matcap`, `shader-grain`, `shader-blur` | [Plan](docs/plans/2026-10-18-motion-kit-v0.9.md); commit/tag pendientes del usuario |

Cada nombre abre su página `/<nombre>` con vanilla y React. Los efectos GPU se importan explícitamente desde `@yewdiel21/motion-kit/gl`; mantienen la imagen original cuando WebGL no está disponible. APIs y adaptaciones respecto a los sitios originales en los READMEs y en la [spec de v0.8–v0.9](docs/specs/2026-10-18-motion-kit-v0.8-v0.9-design.md).

`pnpm verify:versions` comprueba las páginas v0.7–v0.9, interacciones y píxeles GPU en Chromium, escritorio y móvil con movimiento reducido; guarda capturas en `screens/versions/`. Requiere `pnpm build` y `pnpm --filter playground build` previos, y Edge/Chrome/Chromium instalado (o `MK_BROWSER`).

- Después — El portfolio y Kayro consumen el paquete.

Diseño completo en [`docs/specs/2026-10-16-motion-kit-stepbro-design.md`](docs/specs/2026-10-16-motion-kit-stepbro-design.md). Créditos y alcance en [NOTICE](NOTICE).
