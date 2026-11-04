# motion-kit

Componentes de movimiento, controles y temas para **Astro/HTML** y **React/Next.js**. Paquete público en npm: `@yewdiel21/motion-kit`.

[Abrir playground](https://motion-kit-playground.vercel.app) · Ejemplos vanilla y React de todos los componentes.

| Entrada | Contenido |
|---|---|
| `@yewdiel21/motion-kit` | Factories, funciones de movimiento, curvas y tiempos |
| `/auto` | Inicialización con `data-mk` y script de cabecera |
| `/react` | Hooks y componentes React |
| `/elements` | Custom elements |
| `/theme`, `/theme/generate` | Temas, modos y generador de paletas |
| `/gl` | Efectos WebGL opcionales |
| `/css`, `/css/themes`, `/css/fonts` | Estilos, temas y tipografía |

## Recetas

| Nombre | Función | Desde |
|---|---|---|
| `spring-cards` | Tarjetas que entran con resorte y responden al movimiento del puntero. | 0.1.0 |
| `curved-carousel` | Carrusel en arco con arrastre, inercia, snap, bucle, rueda y teclado. | 0.1.0 |
| `pile` | Pila de tarjetas giradas que crece al entrar en pantalla. | 0.1.0 |
| `words` | Palabras o letras que crecen desde la base con entrada escalonada. | 0.1.0 |
| `flow` | Entrada escalonada con desplazamiento, desenfoque y opacidad. | 0.1.0 |
| `pop` | Aparición de un elemento mediante escala y rebote. | 0.1.0 |
| `fit-text` | Texto de una línea que se ajusta al ancho de su contenedor. | 0.1.0 |
| `stretch-footer` | Footer que aparece detrás de la página y estira su título con el scroll. | 0.1.0 |
| `radial-menu` | Menú con opciones que se despliegan en arco alrededor de un botón. | 0.1.0 |
| `pill` | Botón píldora y enlaces con respuesta de escala al interactuar. | 0.1.0 |
| `tabs` | Pestañas con indicador deslizante y navegación por teclado. | 0.2.0 |
| `counter` | Contador que anima los cambios de valor con formato configurable. | 0.2.0 |
| `details` | Paneles details con apertura y cierre animados. | 0.2.0 |
| `reveal` | Revelado de una superficie desde un punto o elemento. | 0.2.0 |
| `reflow` | Transición de posición de elementos cuando cambia su distribución. | 0.2.0 |
| `slot-text` | Texto cuyas letras ruedan al cambiar su contenido. | 0.2.0 |
| `sortable` | Listas y kanban con reordenamiento por arrastre o teclado. | 0.4.0 |
| `mask-text` | Texto que aparece desde una máscara por líneas, palabras o caracteres. | 0.6.0 |
| `cascade` | Entrada escalonada de líneas, separadores y bloques. | 0.6.0 |
| `text-roll` | Letras que giran como un rodillo y regresan a su posición. | 0.6.0 |
| `letters` | Letras que crecen al pasar el puntero o parpadean con una paleta. | 0.6.0 |
| `parallax` | Imagen que se desplaza y escala dentro de su marco con el scroll. | 0.6.0 |
| `depth-grid` | Grid de imágenes que se reúne desde la profundidad con el scroll. | 0.6.0 |
| `frame-zoom` | Marco e imagen que escalan en direcciones opuestas con el scroll. | 0.6.0 |
| `contrast` | Cabecera que cambia de tono según la sección situada debajo. | 0.6.0 |
| `marquee` | Banda continua horizontal o vertical con copias decorativas. | 0.6.0 |
| `card-dock` | Tarjetas apiladas que se despliegan al señalar, enfocar o tocar. | 0.7.0 |
| `snap-strip` | Tira de tarjetas con scroll-snap, autoplay y pausa al interactuar. | 0.7.0 |
| `fill-text` | Texto que se rellena progresivamente con el scroll. | 0.7.0 |
| `particle-hero` | Nube de partículas en GPU que forma palabras, con fallback Canvas2D. | 0.7.0 |
| `ticket-menu` | Menú boleto con recorte de apertura, filas escalonadas, foco y teclado. | 0.8.0 |
| `infinite-reel` | Reel infinito horizontal o vertical con rueda, arrastre e inercia. | 0.8.0 |
| `repel-bento` | Grid bento con entrada de resorte y repulsión entre tarjetas. | 0.8.0 |
| `rotator` | Rotador de contenido con autoplay, controles y pausa al enfocar o señalar. | 0.8.0 |
| `drag-ruler` | Regla numérica con arrastre, límites, paso y teclado. | 0.8.0 |
| `dock-pill` | Indicador con resorte que sigue la opción activa de un dock. | 0.8.0 |
| `liquid-blend` | Mezcla de dos imágenes con deformación de sus coordenadas UV. | 0.9.0 |
| `matcap` | Superficie esférica iluminada con un mapa de material y luz hemisférica. | 0.9.0 |
| `shader-grain` | Grano de película generado y animado mediante shader. | 0.9.0 |
| `shader-blur` | Desenfoque direccional de siete muestras mediante shader. | 0.9.0 |

Cada pieza incluye marcado, opciones, controles y ejemplos en `packages/motion-kit/src/recipes/<nombre>/README.md` o `src/gl/<nombre>/README.md`.

## Componentes

| Nombre | Función | Desde |
|---|---|---|
| `theme-picker` | Selector de temas con muestras de color y selección animada. | 0.2.0 |
| `dialog` | Diálogo con apertura desde un botón, variantes morph, liquid y sheet, y gestos. | 0.3.0 |
| `menu` | Menú de opciones anclado a un botón, con entrada escalonada y teclado. | 0.3.0 |
| `toast` | Pila de notificaciones con apertura desde un botón y gestos para descartar. | 0.3.0 |
| `chat-background` | Fondo de manchas animadas cuya energía puede seguir al micrófono. | 0.4.0 |
| `chat` | Chat con burbujas animadas, estado de espera y campo de entrada adaptable. | 0.4.0 |
| `nav` | Navegación con siete estilos de escritorio y una barra de cristal en móvil. | 0.4.0 |
| `steps` | Flujo por pasos con transiciones, contador, foco y estado ocupado. | 0.4.0 |
| `cursor` | Cursor de cristal con texto o círculo que sigue al puntero en una zona. | 0.6.0 |
| `island` | Barra flotante de cristal que se expande en paneles de menú y carrito. | 0.7.0 |

Los componentes incluyen motor, CSS, custom element, componente React y README en `packages/motion-kit/src/components/<nombre>/`.

## Controles y efectos

| Pieza | Función |
|---|---|
| `.mk-button`, `.mk-field`, `.mk-switch`, `.mk-checkbox`, `.mk-chip` | Controles CSS con estados de foco, selección y error |
| `.mk-segmented`, `.mk-icon` | Grupos segmentados e iconos |
| `.mk-glass` | Superficie de cristal con borde, brillo y sombra |
| `.mk-burger`, `.mk-button--roll` | Botón de menú y texto que rueda |
| `animate()`, `leave()` | Entradas, salidas, colapso, resaltado y sacudidas |
| `.mk-loading`, `.mk-shimmer` | Estados de carga y brillo |
| `.mk-text-gradient`, `.mk-text-rainbow` | Texto con degradado |
| `.mk-frost`, `<Frost />` | Desenfoque progresivo hacia un borde |
| `.mk-float`, `.mk-grain` | Flotación y grano de película |
| `.mk-success`, `confetti()` | Confirmación y confeti |
| `motionSpring()`, `springLinear()` | Resortes para GSAP y CSS |

## Tokens y temas

- 19 temas con 37 roles de color, modos claro, oscuro y sistema.
- Variables semánticas `--mk-*` para color, tipografía, forma, espacio y movimiento.
- `setTheme()`, `setMode()` e inicialización sin destello.
- `applyTheme(seed)` y CLI para generar una paleta desde un color.
- Referencia en [design.md](packages/motion-kit/skills/motion-kit/reference/design.md) y ejemplos en `/design` del playground.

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
npx @yewdiel21/motion-kit skill # en .claude/skills/ del proyecto
npx @yewdiel21/motion-kit skill --global # en ~/.claude/skills/
```

Después basta con pedir "pon el selector de tema en ajustes" o "tabs con indicador para los filtros": la skill conoce el markup, las opciones y las reglas.

## Desarrollo

```sh
pnpm install
pnpm build # dist/ (ESM + tipos) y dist/index.css + dist/css/**
pnpm test # vitest: núcleo, movimiento, recetas, temas, generador, elements, React, CLI, registry
pnpm typecheck
pnpm dev # playground: cada entrada en vanilla y React lado a lado, selector de tema y modo, /design
pnpm screens # capturas a 1440/390 px, con movimiento reducido y en oscuro
pnpm timings # mide la apertura y el cierre de dialog, menu y toast
```

Los temas incluidos están en `packages/motion-kit/src/css/themes/`; el generador permite crear paletas adicionales desde un color.

## Playground en Vercel

Producción: [motion-kit-playground.vercel.app](https://motion-kit-playground.vercel.app).

La portada utiliza OLED y presenta el catálogo con búsqueda, filtros, previews interactivas y vista ampliada. Portfolio enlaza directamente al [sitio de Yewdiel Medina](https://portfolio-14t2.vercel.app/). Las páginas individuales conservan los ejemplos vanilla y React.

El catálogo está hecho con piezas del propio kit: las categorías son `tabs`, ⌘K/Ctrl+K o «/» abren `command-search` (crece desde el buscador y abre la demo elegida), las tarjetas cargan con `skeleton`, «Sin resultados» es un `empty-state` y «Ver más» un `loading-button`.

Cada tarjeta muestra un póster WebP (`apps/playground/public/previews/`, ~15 KB cada uno) y la demo en vivo solo se monta al dejar el puntero encima o enfocar la tarjeta (una a la vez) y en la vista ampliada; así la portada no carga ningún iframe al abrirse. Las demos sin póster se previsualizan en vivo, como máximo tres cargando a la vez. Cuando cambie una demo, regenera su póster sobre un build fresco: `pnpm --filter playground build && pnpm --filter playground posters -- --only nombre` (sin `--only` rehace todos; `--missing` solo los que faltan). El script usa Edge o Chrome (o `MK_BROWSER`), espera a que la demo deje de moverse y actualiza `src/lib/posters.json`.

Al pulsar una preview se abre el `Dialog` de Motion Kit desde la tarjeta. Dentro se muestran la demo interactiva y su instalación; los imports de Vanilla, React y CSS se presentan con el `CodeBlock` del kit y se pueden copiar.

El playground consume el paquete local mediante `workspace:*`. El build de Vercel construye primero la biblioteca para mostrar exactamente el código del despliegue. `pnpm --filter playground test` comprueba la búsqueda, los filtros y el ciclo de vida de las previews.

El proyecto se despliega desde la raíz del workspace. `vercel.json` instala pnpm 11.2.2, construye el paquete y el playground, y publica solo `apps/playground/dist`. `.vercelignore` excluye credenciales, archivos de investigación y artefactos locales de la subida.

```sh
npx --yes vercel@64.5.0 login
npx --yes vercel@64.5.0 link --project motion-kit-playground
npx --yes vercel@64.5.0 deploy --prod
```

## Publicar

Versión publicada: [`@yewdiel21/motion-kit@0.19.1`](https://www.npmjs.com/package/@yewdiel21/motion-kit/v/0.19.1), etiqueta `latest`. Parche de la serie 0.19: limita los iconos de `pill-button`, mantiene la flecha centrada en hover y corrige el ancho de los títulos y el arrastre de `scroll-island`. Registro y verificaciones en [docs/releases/2026-11-03-motion-kit-0.19.1.md](docs/releases/2026-11-03-motion-kit-0.19.1.md).

Primera publicación pública: [`@yewdiel21/motion-kit@0.9.0`](https://www.npmjs.com/package/@yewdiel21/motion-kit). Para la siguiente publicación, incrementa primero la versión del paquete y usa el tarball de esa nueva versión; npm no permite reemplazar una versión publicada. Registro de la publicación en [docs/releases/2026-10-18-npm-0.9.0.md](docs/releases/2026-10-18-npm-0.9.0.md).

```sh
pnpm typecheck
pnpm build
pnpm test
pnpm run pack
npm login --registry=https://registry.npmjs.org/
npm publish ./release/yewdiel21-motion-kit-0.19.1.tgz --access public --registry=https://registry.npmjs.org/
```

`pnpm run pack` genera el tarball en `release/`; `prepack` construye ESM, tipos y CSS. Usa `run`: `pnpm pack` en la raíz es el comando nativo y empaquetaría el workspace privado. Publica el tarball revisado, usando la versión del nombre de archivo. La cuenta debe controlar el scope `@yewdiel21`. Para futuras versiones, actualiza la versión del paquete antes de generar el siguiente tarball.

El workflow `release.yml` publica en npm al subir un tag `v*`, comprobando que coincide con la versión. Usa [Trusted Publishing de npm](https://docs.npmjs.com/trusted-publishers/) con OIDC: después de la primera publicación, configura en los ajustes del paquete el usuario GitHub `YewdielMartinez`, repositorio `motion-kit`, workflow `release.yml` y permiso de publicación directa. No requiere `NPM_TOKEN` ni `GITHUB_TOKEN` para publicar. El workflow debe estar subido al repositorio antes de activarlo con un tag.

## Hoja de ruta

| Versión | Contenido implementado y disponible en el playground | Cierre |
|---|---|---|
| v0.7 | `island`, `card-dock`, `snap-strip`, `fill-text`, `/gl` con `particle-hero`; correcciones de scroll de v0.6 | [Plan](docs/plans/2026-10-18-motion-kit-v0.7.md) |
| v0.8 | `ticket-menu`, `infinite-reel`, `repel-bento`, `rotator`, `drag-ruler`, `dock-pill` | [Plan](docs/plans/2026-10-18-motion-kit-v0.8.md) |
| v0.9 | `/gl` con `liquid-blend`, `matcap`, `shader-grain`, `shader-blur` | [Plan](docs/plans/2026-10-18-motion-kit-v0.9.md) |
| v0.14 | 22 componentes de aplicación: `tooltip`, `popover`, `loading-button`, `breadcrumb`, `empty-state`, `stat-card`, `chart-tooltip`, `multi-select`, `tag-input`, `date-time-picker`, `filter-builder`, `timeline`, `activity-feed`, `tree-view`, `file-explorer`, `json-viewer`, `virtual-list`, `resizable-panel`, `split-view`, `data-table`, `editable-table`, `rich-text-editor` | Sección de abajo |
| v0.13 | 7 componentes de entrada: `color-slider`, `color-area`, `color-field`, `color-picker`, `time-field`, `range-calendar`, `date-range-picker`; `command-search` crece desde su botón | Sección de abajo |
| v0.12 | 10 microinteracciones: `credit-card`, `command-search`, `hold-confirm`, `image-preview`, `like-button`, `notification-bell`, `password-strength`, `scratch-card`, `star-rating`, `swipe-actions`; los componentes de 0.11 pasan a la línea Melon Mind (`code-block` con resaltado, `chart` monocromo, `link-preview` nuevo, movimiento en `progress` y `range-slider`) | Sección de abajo |
| v0.11 | 10 componentes reutilizables: `attachment`, `skeleton`, `questionnaire`, `code-block`, `context-menu`, `drawer`, `link-preview`, `progress`, `range-slider`, `chart`; `hover-card` dentro del viewport; bloque de instalación en el playground | Sección de abajo |
| v0.10 | 19 entradas de referencias: `quantity`, `pagination`, `hover-card`, `input-otp`, `studio-dock`, `trailer`, `calendar`, `slot-picker`, `joined-cta`, `image-zoom`, `font-cycle`, `thumbnail-nav`, `action-button`, `film-hero`, `editorial-reveal`, `weight-hover`, `sticker`, `scroll-dock`, `local-clock`; control `.mk-status` | Secciones de abajo |

Cada nombre abre su página `/<nombre>` con vanilla y React. Los efectos GPU se importan explícitamente desde `@yewdiel21/motion-kit/gl`; mantienen la imagen HTML cuando WebGL no está disponible. APIs, opciones y controles en los READMEs y en la [spec de v0.8–v0.9](docs/specs/2026-10-18-motion-kit-v0.8-v0.9-design.md).

`pnpm verify:versions` comprueba las páginas v0.7–v0.9, interacciones y píxeles GPU en Chromium, escritorio y móvil con movimiento reducido; guarda capturas en `screens/versions/`. Requiere `pnpm build` y `pnpm --filter playground build` previos, y Edge/Chrome/Chromium instalado (o `MK_BROWSER`).

Diseño completo en [`docs/specs/2026-10-16-motion-kit-components-design.md`](docs/specs/2026-10-16-motion-kit-components-design.md). Avisos de licencia en [NOTICE](NOTICE).

## Componentes de aplicación · 0.14.0

Veintidós componentes con microinteracciones GSAP sobre la línea de Melon Mind, cada uno con motor, React, elemento propio, CSS independiente, README en español y demos vanilla y React.

- **Superficies y avisos**: `tooltip` (se coloca solo y su flecha sigue al ancla), `popover` (panel interactivo que crece desde su botón), `loading-button` (cargando, éxito y error), `empty-state` (ilustraciones dibujadas con un leve movimiento) y `breadcrumb` (pliega los niveles intermedios y se desliza al cambiar la ruta).
- **Datos de un vistazo**: `stat-card` (cifra que cuenta, tendencia, gráfica pequeña y meta) y `chart-tooltip` (tooltip avanzado para `chart` o por su cuenta).
- **Entradas**: `multi-select` (chips y búsqueda), `tag-input` (autocompletado), `date-time-picker` (fecha y hora en un control) y `filter-builder` (condiciones y grupos Y/O).
- **Estructuras**: `timeline`, `activity-feed` (novedades en vivo), `tree-view` (casillas de tres estados y búsqueda), `file-explorer` (árbol, ruta, lista o cuadrícula y arrastrar para mover), `json-viewer` (nodos, tipos y copia) y `virtual-list` (miles de filas, solo lo visible).
- **Diseño y datos**: `resizable-panel` y `split-view` (divisores que se arrastran, ceden como goma y cierran un panel), `data-table` (orden, búsqueda, filtros, selección con acciones, páginas, menú por fila y columnas), `editable-table` (edición en el lugar, validación y guardado) y `rich-text-editor` (barra, atajos de Markdown, pegado limpio y enlaces).

## Color, fechas y hora · 0.13.0

Siete componentes de entrada con microinteracciones GSAP sobre la línea de Melon Mind (radios moderados: campos de 12 px, paneles de 20 px).

- **`color-slider`**, **`color-area`** y **`color-field`**: canal de color con pista degradada, área de saturación y brillo, y campo hex/rgb/hsl; el pulgar crece al agarrarlo y aparece una lupa con el color.
- **`color-picker`**: una muestra que crece hasta un panel con área, tono, opacidad, código, colores guardados y cuentagotas (o el panel en línea).
- **`time-field`**: hora por segmentos (24 h o a. m./p. m.); los dígitos ruedan y una píldora sigue al segmento con foco.
- **`range-calendar`** y **`date-range-picker`**: rango en dos clics con vista previa, banda que se dibuja, días no disponibles y teclado completo; el selector crece desde su botón y admite atajos.

`command-search` ahora crece desde el botón que la abre y se pliega en él al cerrar.

## Microinteracciones · 0.12.0

Diez componentes con microinteracciones GSAP sobre la línea de diseño de Melon Mind: superficies neutras, acento escaso, cristal inverso, radios moderados y curvas propias (`click`, `playful`, `pop`, `wipe`, `shake`). Cada uno trae factory, React, custom element, CSS propio y demos vanilla/React, y respeta el movimiento reducido.

- **`credit-card`**: la tarjeta se rellena al escribir (los caracteres ruedan y un marco sigue al campo activo), detecta la marca, valida Luhn y caducidad y gira en 3D al llegar al CVC.
- **`command-search`**: paleta Ctrl/⌘ K con búsqueda aproximada, coincidencias marcadas, grupos, flechas y Enter.
- **`hold-confirm`**: el propio botón se llena mientras se mantiene pulsado; soltar antes cancela.
- **`image-preview`**: la miniatura crece hasta un diálogo con flechas, deslizar, zoom con doble clic y cierre arrastrando hacia abajo.
- **`like-button`** (corazón con partículas y contador que rueda) y **`notification-bell`** (la campana se balancea, el contador salta y el mensaje aparece del lado con espacio).
- **`password-strength`**: medidor de cuatro segmentos, reglas en vivo y mostrar/ocultar.
- **`scratch-card`**: cubierta metalizada que se rasca con el dedo o el ratón, revelado con confeti y botón para teclado.
- **`star-rating`** y **`swipe-actions`** (filas que se deslizan para mostrar acciones; un deslizamiento largo ejecuta la principal).

Los componentes de 0.11 adoptan la misma línea: `code-block` es un editor oscuro con resaltado de sintaxis propio; `chart` usa una serie monocroma con valor final y anima el primer trazo y los cambios; `progress` y `range-slider` se deslizan entre valores; `link-preview` estrena tarjeta y variante `row`. Las ayudas de movimiento (`press`, `blurIn`, `blurOut`, `collapse`, `shake`, `ringPulse`, `burst`, `rollDigits`) se exportan. `node scripts/verify-reusable-ui.mjs` comprueba ahora las 21 entradas en navegador.

## Componentes reutilizables · 0.11.0

Diez componentes de uso diario con factory, React y custom element, CSS propio y demos vanilla/React. Siguen los tokens `--mk-*`, los temas claro/oscuro y el movimiento reducido; datos, subidas y persistencia son de la app que los usa.

- **`attachment`**: selector nativo y zona para soltar; valida tipo, tamaño y cantidad, muestra progreso y estado que informa la app y revoca las vistas previas.
- **`skeleton`**: texto, avatar, imagen o tarjeta con pulso o brillo; contenido real oculto sólo mientras carga.
- **`questionnaire`**: pasos sobre un formulario nativo (texto, única, múltiple), validación por paso, foco en el primer error y finalización única; usa `steps`.
- **`code-block`**: título, lenguaje, números de línea y copiar con confirmación o error; el código siempre es texto.
- **`context-menu`**: clic derecho, tecla Menú, Shift+F10 o pulsación larga; dentro del viewport y con retorno de foco; usa `menu`.
- **`drawer`**: panel izquierdo/derecho u hoja inferior sobre el motor de `dialog`, con foco, Escape y bloqueo de scroll.
- **`link-preview`**: tarjeta de enlace o vista previa al señalar, con metadatos de la app y sólo enlaces http(s)/relativos.
- **`progress`**, **`range-slider`** y **`chart`** (SVG de línea, área y barras agrupadas/apiladas con tooltip, teclado y tabla accesible).

`hover-card` conserva su API y ahora cambia de lado y se desplaza para no salirse de la pantalla. El índice y cada página del playground muestran `npm install @yewdiel21/motion-kit gsap` con botón copiar y los imports de vanilla, custom element, React y CSS. `node scripts/verify-reusable-ui.mjs` comprueba en navegador las once entradas (escritorio/móvil, claro/oscuro, movimiento reducido) con un CDP local y guarda capturas en `screens/reusable-ui/`.

## Referencias y controles · 0.10.0

Se añadieron 13 piezas con demos vanilla/React: `joined-cta`, `quantity`, `image-zoom`, `font-cycle`, `thumbnail-nav`, `action-button`, `film-hero`, `trailer`, `studio-dock`, `editorial-reveal`, `pagination`, `hover-card` e `input-otp`.

Los patrones provienen de la investigación de Silvia Sguotti, Bernice, Mat Voyce, Ottografie, A24, Don't Look Up, Mubien y CoMinVi. La investigación distingue lo observado, las adaptaciones y los límites. No se incluyen recursos originales de esos sitios.

Los nuevos componentes `quantity`, `pagination`, `hover-card`, `input-otp`, `studio-dock` y `trailer` tienen factory, React y custom element. Las demás entradas tienen factory, hook y `autoInit()`. Todos incluyen `destroy()`, soporte de teclado y movimiento reducido.

## Melon Mind y DOVV Studio · 0.10.0

Seis entradas más, con demos vanilla y React:

- **`calendar`** (componente, Melon Mind): vista de mes y semana con eventos. Los días entran escalonados cada 5 ms y los eventos cada 20 ms; al cambiar de mes la rejilla se desliza ±30 px en 0.25 s. Rejilla ARIA con teclado.
- **`slot-picker`** (componente, Melon Mind): día y horario para citas o reservas. Los horarios se deslizan al cambiar de día, aceptan listas, mapas o promesas, y un input oculto los lleva a un `<form>`.
- **`weight-hover`** (receta, DOVV): el peso de cada letra baja al acercarse el puntero (900 → 200 en 400 px). Requiere una fuente variable.
- **`sticker`** (receta, DOVV): sticker holográfico con entrada pop. Se despega arrastrando, se lleva, cae con gravedad y vuelve a su sitio.
- **`scroll-dock`** (receta, DOVV): cápsula de navegación que sube con el scroll y se esconde en el footer.
- **`local-clock`** (receta, DOVV): hora en vivo de una zona horaria.
- **`.mk-status`** (controles): píldora de disponibilidad con un punto que late.

Las tablas de Melon Mind ya están cubiertas por `animate(el, 'highlight')` y `leave(el, 'collapse')` de efectos.

## Barra de desplazamiento · 0.19.0

Nuevo componente `scroll-area`: la barra del sistema desaparece y en su lugar va una barra con la línea del kit. El desplazamiento sigue siendo nativo (teclado, tacto, inercia, `scroll-snap`, buscar en la página).

- **Reposo:** píldora de 6 px que aparece al pasar el puntero o al desplazar y se desvanece 0,9 s después.
- **Sobre la barra:** carril tonal y crecimiento a 10 px con la curva swing.
- **Arrastre:** pulsación, acento y seguimiento del puntero sin retraso.
- **Clic en el carril:** desliza hasta ese punto; se interrumpe con la rueda, un toque o una tecla.
- **Extras:** fundidos en los bordes con contenido oculto, barra horizontal y botón opcional «Volver arriba».

`Select`, `dialog`, `command-search`, `code-block` y `heatmap-chart` ya lo usan, así que dejan de mostrar la barra gris del sistema sobre sus esquinas redondeadas. Movimiento reducido conserva todas las funciones. No se añaden dependencias de ejecución.

## Línea visual y nuevos componentes · 0.18.0

Se rediseñan los cinco componentes de 0.17 con las referencias locales Melonmind/Stepbro y la capa de microinteracciones compartida. La rueda usa un cilindro 3D con proyección curva, profundidad e inercia táctil. Firma, audio, mensajes y menú incorporan respuesta de pulsación, foco, selección y transiciones. Las reglas permanentes de diseño están en [AGENTS.md](AGENTS.md).

Quince componentes nuevos, con motor vanilla, React, custom element, CSS y demos funcionales:

- Formularios: `stepper` (cuatro variantes), `radio-group` (tres variantes), `equalizer-slider`, `temperature-slider` y `rating-scale`.
- Superficies: `notification-stack`, `bento-grid`, `scroll-preview-dock` y `sticky-header`.
- Movimiento y acciones: `handwriting-text`, `particle-button`, `magnetize-button`, `badge-button`, `morphing-page-dots` y `not-found`. El playground también utiliza el nuevo estado 404 en rutas inexistentes.

Se mantienen los temas, los controles nativos de formulario, teclado/tacto y movimiento reducido. No se añaden dependencias de ejecución.

## Firma, audio y navegación · 0.17.0

Esta tanda añade cinco componentes con motor vanilla, React, custom element, documentación y demos interactivas:

| Componente | Función |
| --- | --- |
| [`signature-pad`](https://motion-kit-playground.vercel.app/signature-pad/) | Firma con ratón, lápiz o dedo; deshacer/rehacer; guardar trazos; exportar SVG/PNG transparente. |
| [`waveform-player`](https://motion-kit-playground.vercel.app/waveform-player/) | Audio real con onda, búsqueda, velocidad y estados de carga/error. Los picos se proporcionan como datos. |
| [`voice-message-bubble`](https://motion-kit-playground.vercel.app/voice-message-bubble/) | Mensajes entrantes y salientes con reproductor, autor, hora y estado. |
| [`drilldown-menu`](https://motion-kit-playground.vercel.app/drilldown-menu/) | Acciones por niveles, transiciones, breadcrumbs y teclado. |
| [`wheel-picker`](https://motion-kit-playground.vercel.app/wheel-picker/) | Selector con scroll táctil, arrastre de ratón, teclado, opciones deshabilitadas y valor de formulario. |

Todos siguen los tokens del tema y respetan movimiento reducido. Las demos de audio reproducen un sonido original sintetizado de seis segundos. No se añaden dependencias de ejecución.

## Controles y gráficos · 0.15.0

- `pill-button`: el fondo de la píldora se reúne junto al icono; también tiene una variante inversa.
- `toolbar`: selector elástico tipo slime, orientación vertical u horizontal y etiquetas que siguen la selección.
- `bidirectional-slider`: volumen, balance o ajustes alrededor de un origen, con teclado y burbuja de valor.
- `orbit-menu`: acciones alrededor de un botón central, con entrada escalonada, foco y Escape.
- `voice-dots`: espera, escucha, pensamiento y habla; sigue un `MediaStream`, audio/video o niveles de tu aplicación.
- `chart`: línea, área, barras, combinación por serie y áreas por rangos con `lowerValues`.
- `pie-chart`, `radar-chart`, `radial-chart`, `sankey-chart` y `heatmap-chart`: datos animados, tooltips, selección por teclado y tablas accesibles.

Cada pieza incluye factory vanilla, custom element, componente React, estilos individuales, documentación y demos interactivas. Los gráficos nuevos comparten los tokens de color y actualizan sus datos sin desmontarse. Las animaciones respetan `prefers-reduced-motion`.

```tsx
import '@yewdiel21/motion-kit/css';
import { PillButton, Toolbar, VoiceDots, Chart, PieChart } from '@yewdiel21/motion-kit/react';
```

Los cambios de 0.15 también incluyen `select`, `add-to-cart` y `scroll-island`, que ya estaban implementados antes de esta continuación.
