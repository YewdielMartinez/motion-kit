# Motion Kit — Sistema de Diseño y Movimiento (`DESIGN.md`)

Documento de referencia visual, arquitectónico y de microinteracciones de **Motion Kit** (`@yewdiel21/motion-kit`). Define los tokens semánticos, la jerarquía tonal, la tipografía, la geometría, las curvas de movimiento en GSAP/CSS y las reglas de comportamiento que comparten sus 164 piezas para **Vanilla TS, Astro y React**.

---

## 1. Filosofía y Principios

1. **Superficies tonales neutras, acento con propósito:** La interfaz descansa sobre una escala tonal limpia (`--mk-surface-1` a `--mk-surface-5`) y contornos sutiles (`--mk-outline-soft`). El color de acento (`--mk-accent`, `--mk-accent-soft`) **solo aparece donde comunica estado activo, selección o foco**.
2. **Píldoras para selección y acción:** Los selectores activos, pestañas (`tabs`), docks (`dock-pill`), filtros (`chip`) y acciones principales adoptan geometría de cápsula (`border-radius: 999px`) con indicadores deslizantes animados.
3. **Ningún componente está terminado sin respuesta física:** Toda interacción tiene confirmación visual inmediata: compresión elástica al pulsar (`press`), viaje con rebote controlado al cambiar selección (`EASE.swatch`), desenfoque progresivo al entrar o salir (`blurIn` / `blurOut`), rotación vertical en cifras (`rollDigits`) y sacudida horizontal ante errores (`shake`).
4. **Control inmediato e interrumpible:** Al arrastrar un slider, rueda o panel, el valor y la posición responden en el mismo frame sin retraso. Ninguna animación bloquea el control; cualquier tween o timeline puede interrumpirse a mitad de recorrido y retomar desde su posición actual.
5. **Proyección 3D auténtica:** Los selectores cilíndricos (`wheel-picker`) y carruseles curvos proyectan cada fila sobre un cilindro real en 3D (`rotateX`, `translateY`, `translateZ` y `perspective`), nunca inclinando una lista plana.
6. **Accesibilidad y limpieza (`destroy()`):** Se preservan los controles nativos de formulario (`<input>`, `<select>`, `<dialog>`), el manejo completo por teclado y `prefers-reduced-motion: reduce` (que conserva todas las funciones eliminando el desplazamiento). Toda instancia expone `destroy()` idempotente para liberar tweens, listeners, `ResizeObserver` y timers.

---

## 2. Sistema de Color y Temas (`--mk-*`)

Cada tema define los **37 roles de color de Material 3** (`--md-sys-color-*`) en modo claro y oscuro. Sobre ellos, Motion Kit expone una **capa semántica de 22 tokens `--mk-*`** en `packages/motion-kit/src/css/tokens.css` que utilizan todos los componentes:

### 2.1 Tokens Semánticos de Color

| Token `--mk-*` | Rol Material 3 subyacente | Uso en el sistema |
| :--- | :--- | :--- |
| `--mk-bg` | `--md-sys-color-background` | Lienzo principal de la página |
| `--mk-surface` | `--md-sys-color-surface` | Superficie base de contenedores |
| `--mk-surface-1` | `--md-sys-color-surface-container-lowest` | Tarjetas sutiles, fondos de código e inputs en reposo |
| `--mk-surface-2` | `--md-sys-color-surface-container-low` | Superficies elevadas nivel 2, hover suave en filas |
| `--mk-surface-3` | `--md-sys-color-surface-container` | Controles tonales, pistas de sliders, píldoras inactivas |
| `--mk-surface-4` | `--md-sys-color-surface-container-high` | Campos de texto (`.mk-field`), chips y hover activo |
| `--mk-surface-5` | `--md-sys-color-surface-container-highest` | Máxima elevación tonal, cabeceras de tabla o elementos presionados |
| `--mk-text` | `--md-sys-color-on-surface` | Texto primario, iconos activos y trazos principales |
| `--mk-muted` | `--md-sys-color-on-surface-variant` | Texto secundario, etiquetas, metadatos y placeholders |
| `--mk-accent` | `--md-sys-color-primary` | Indicadores activos, foco, cursores y líneas de énfasis |
| `--mk-on-accent` | `--md-sys-color-on-primary` | Texto/icono sobre `--mk-accent` |
| `--mk-accent-soft` | `--md-sys-color-primary-container` | Relleno de botones primarios (`.mk-button`) y chips seleccionados |
| `--mk-on-accent-soft` | `--md-sys-color-on-primary-container` | Texto/icono sobre `--mk-accent-soft` |
| `--mk-secondary-soft` | `--md-sys-color-secondary-container` | Superficie secundaria de apoyo y badges |
| `--mk-on-secondary-soft` | `--md-sys-color-on-secondary-container` | Texto sobre `--mk-secondary-soft` |
| `--mk-outline` | `--md-sys-color-outline` | Bordes de controles enfocados o divisores marcados |
| `--mk-outline-soft` | `--md-sys-color-outline-variant` | Bordes de tarjetas, tablas, divisores de `1px` y carriles |
| `--mk-error` | `--md-sys-color-error` | Borde y texto de validación fallida o acción destructiva |
| `--mk-on-error` | `--md-sys-color-on-error` | Texto sobre `--mk-error` |
| `--mk-error-soft` | `--md-sys-color-error-container` | Fondo suave de alerta o campo con error |
| `--mk-on-error-soft` | `--md-sys-color-on-error-container` | Texto sobre `--mk-error-soft` |
| `--mk-scrim` / `--mk-shadow-color` | `--md-sys-color-scrim` / `shadow` | Velos de modal (`backdrop`) y sombras proyectadas |

### 2.2 Tema Insignia: `oled` (Negro Puro `#000000` / Blanco Puro `#ffffff`)

Definido en `packages/motion-kit/src/css/themes/oled.css`, es el tema por defecto de la documentación y presenta contraste monocromo extremo tanto en modo oscuro como en modo claro:

| Token | Modo Oscuro (`data-mk-mode="dark"`) | Modo Claro (`data-mk-mode="light"`) |
| :--- | :--- | :--- |
| `--mk-bg` / `--mk-surface` | `#000000` | `#ffffff` |
| `--mk-surface-1` | `#050505` | `#ffffff` |
| `--mk-surface-2` | `#0c0c0c` | `#f7f7f7` |
| `--mk-surface-3` | `#121212` | `#f2f2f2` |
| `--mk-surface-4` | `#1a1a1a` | `#ebebeb` |
| `--mk-surface-5` | `#222222` | `#e4e4e4` |
| `--mk-text` | `#ffffff` | `#000000` |
| `--mk-muted` | `#a1a1a1` | `#525252` |
| `--mk-outline` | `#6e6e6e` | `#737373` |
| `--mk-outline-soft` | `#242424` | `#e2e2e2` |
| `--mk-accent` / `--mk-accent-soft` | `#ffffff` (texto `#000000`) | `#000000` (texto `#ffffff`) |

### 2.3 Catálogo de 19 Temas Incorporados

* **Visibles en el selector por defecto:** `neogreen` (semilla `#00e563`), `oled`, `blue` (`#b3c5ff`), `purple` (`#d2bcff`), `red` (`#ffb4ac`), `pink` (`#f7acff`), `pastel-pink` (`#ffcee8`), `brown` (`#ffb783`), `super-blue` (`#bcc2ff`), `gray` (`#c6c6c6`).
* **Adicionales disponibles por atributo `data-mk-theme="<id>"`:** `black`, `green`, `orange`, `cold-blue`, `modern-1`, `funny`, `new`, `new2`, `black-green`.
* **Generación dinámica:** `generateTheme(seed, { variant })` y `applyTheme(seed, { id })` en `@yewdiel21/motion-kit/theme/generate` crean los 37 roles a partir de cualquier color hexadecimal (`tonal-spot`, `vibrant`, `expressive`, `neutral`, `content`, `fidelity`, `monochrome`).

---

## 3. Tipografía y Escala Tipográfica

Cargada desde `packages/motion-kit/src/css/fonts.css` y definida en `packages/motion-kit/src/css/tokens.css`:

* **Sans de interfaz (`--mk-font`):** `'DM Sans', ui-sans-serif, system-ui, sans-serif`
* **Monoespaciada (`--mk-font-mono`):** `'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace` (bloques de código, atajos de teclado, cifras tabulares, badges de versión)
* **Display editorial (portada y marca):** `'Instrument Serif', Georgia, serif` en cursiva (`font-style: italic`) combinada con `DM Sans` en peso `700` (`letter-spacing: -0.06em`)
* **Iconografía (`.mk-icon`):** `'Material Symbols Rounded'` (`font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24`)

### Escala Tipográfica (`.mk-type-<rol>-<tamaño>`)

| Rol | Large (Tamaño / Línea / Peso / Tracking) | Medium (Tamaño / Línea / Peso / Tracking) | Small (Tamaño / Línea / Peso / Tracking) |
| :--- | :--- | :--- | :--- |
| **`display`** | `57px` / `64px` / `400` / `-0.25px` | `45px` / `52px` / `400` / `0px` | `36px` / `44px` / `400` / `0px` |
| **`headline`** | `32px` / `40px` / `400` / `0px` | `28px` / `36px` / `400` / `0px` | `24px` / `32px` / `400` / `0px` |
| **`title`** | `22px` / `28px` / `400` / `0px` | `16px` / `24px` / `500` / `0.15px` | `14px` / `20px` / `500` / `0.1px` |
| **`body`** | `16px` / `24px` / `400` / `0.5px` | `14px` / `20px` / `400` / `0.25px` | `12px` / `16px` / `400` / `0.4px` |
| **`label`** | `14px` / `20px` / `500` / `0.1px` | `12px` / `16px` / `500` / `0.5px` | `11px` / `16px` / `500` / `0.5px` |

---

## 4. Geometría, Radios, Espaciado y Superficies de Cristal

### 4.1 Radios de Borde (`--mk-radius-*`)

| Token | Valor | Aplicación |
| :--- | :--- | :--- |
| `--mk-radius-xs` | `8px` | Checkboxes (`6px`–`8px`), badges internos, teclas `<kbd>` pequeñas |
| `--mk-radius-sm` | `12px` | Botones compactos (`32px`), celdas interactivas, tooltips compactos |
| `--mk-radius-md` | `16px` | Campos `.mk-field`, menús desplegables (`menu`, `select`), tarjetas estándar |
| `--mk-radius-lg` | `24px` | Paneles interactivos, tarjetas Bento y contenedores de demo |
| `--mk-radius-xl` | `32px` | Burbujas (`--mk-radius-bubble`), barras flotantes y contenedores destacados |
| `--mk-radius-2xl` | `40px` | Diálogos modales (`--mk-radius-dialog`; `0px` a pantalla completa en `< 680px`) |
| `--mk-radius-3xl` | `48px` | Ventanas de chat (`--mk-radius-chat`) |
| `--mk-radius-4xl` | `64px` | Docks móviles (`--mk-radius-dock`) |
| `--mk-radius-full` | `999px` | Botones primarios, píldoras de navegación (`dock-pill`), `segmented`, `chip`, `sticky-header` compacto |

### 4.2 Escala de Espaciado (`--mk-space-*`)

Progresión lineal en múltiplos de `4px`:
* `--mk-space-1` (`4px`), `--mk-space-2` (`8px`), `--mk-space-3` (`12px`), `--mk-space-4` (`16px`), `--mk-space-5` (`20px`), `--mk-space-6` (`24px`), `--mk-space-8` (`32px`), `--mk-space-10` (`40px`), `--mk-space-12` (`48px`), `--mk-space-16` (`64px`).
* **Breakpoint de navegación móvil (`--mk-breakpoint`):** `680px`.

### 4.3 Sombras y Superficies Liquid Glass

* **Sombras en capas:**
  * `--mk-shadow`: `0 9px 21px rgb(0 0 0 / 0.1), 0 38px 38px rgb(0 0 0 / 0.09), 0 85px 51px rgb(0 0 0 / 0.05)`
  * `--mk-shadow-soft`: `0 9px 21px rgb(0 0 0 / 0.05), 0 38px 38px rgb(0 0 0 / 0.045), 0 85px 51px rgb(0 0 0 / 0.025)`
* **Cristal inverso (popovers, command-search, chart-tooltip):**
  * `--mk-glass-inverse`: `color-mix(in srgb, var(--mk-text) 86%, transparent)` con `backdrop-filter: blur(16px)`
  * `--mk-glass-bevel`: bisel interior especular `inset 1px 1px 1px 0 color-mix(in srgb, var(--mk-bg) 30%, transparent), inset -1px -1px 1px 0 color-mix(in srgb, var(--mk-bg) 30%, transparent), 0 12px 32px -12px color-mix(in srgb, var(--mk-shadow-color) 40%, transparent)`
* **Control `.mk-glass` (`src/css/controls/glass.css`) y componente `liquid-glass`:**
  * Superficie traslúcida con `backdrop-filter: blur(4px..12px)`, anillo cónico especular en `::before` (`conic-gradient` con máscara `mask-composite: exclude` que rota de `-75deg` a `-125deg` en hover) y banda de brillo diagonal en `::after` (`mix-blend-mode: screen`).

---

## 5. Sistema de Movimiento, Curvas (`EASE`) y Resortes

Registrado en `packages/motion-kit/src/core/gsap.ts` mediante `registerMotion()` y disponible tanto en GSAP (`EASE.*`) como en variables CSS (`--mk-ease-*`).

### 5.1 Curvas de Movimiento (`EASE`)

| Nombre GSAP (`EASE.*`) | Variable CSS | Definición (`cubic-bezier` / `spring`) | Uso canónico |
| :--- | :--- | :--- | :--- |
| `EASE.signature` | `--mk-ease-signature` | Multi-punto (`0 → .562 @ 20% → .88 @ 30% → 1`) | Apertura de diálogos, desplegado de paneles, `rollDigits` y velos |
| `EASE.swatch` | `--mk-ease-swatch` | `cubic-bezier(0.38, 0.49, 0, 1.5)` | Píldoras deslizantes (`slideIndicator`), selección de temas y tabs |
| `EASE.click` | `--mk-ease-click` | `cubic-bezier(0.37, 1.42, 0.37, 1)` | Rebote de retorno en `press()` tras soltar un botón (`500ms`) |
| `EASE.pop` | `--mk-ease-pop` | `cubic-bezier(0.1, 0.8, 0, 1.1)` | Entrada emergente de superficies, menús y popovers (`blurIn({ from: 'pop' })`) |
| `EASE.playful` | `--mk-ease-playful` | `cubic-bezier(0.38, 0.49, 0, 2)` | Morfismo elástico de radio y padding en navegación y barras |
| `EASE.flow` | `--mk-ease-flow` | `cubic-bezier(0.25, 0.1, 0.25, 1)` | Entradas escalonadas de contenido y listas |
| `EASE.sheet` | `--mk-ease-sheet` | `cubic-bezier(0.16, 1, 0.3, 1)` | Hojas laterales (`drawer`) y paneles inferiores (`sheet`) |
| `EASE.close` / `fadeAway` | `--mk-ease-close` | `cubic-bezier(0.56, 0.27, 0, 1)` | Cierre de modales y desvanecimiento de superficies |
| `EASE.blurAway` | `--mk-ease-blur-away` | `cubic-bezier(0.37, 0.35, 0, 1)` | Desenfoque de salida al cerrar una superficie |
| `EASE.slot` | `--mk-ease-slot` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | Giro de caracteres en `slot-text` e iconos |
| `EASE.shake` | — | `cubic-bezier(0.6, 0.6, 0.12, 1.26)` | Sacudida horizontal de error (`shake()`, `±4px` en `500ms`) |
| `EASE.layoutReflow` | — | `springPath(0.52)` | Reordenamiento espacial de tarjetas y listas (`Flip`) |
| `EASE.sortableLand` | — | `springPath(0.62)` | Aterrizaje de un ítem arrastrado en su nueva ranura |

### 5.2 Resortes Físicos (`TIMING.springs`)

Pares `[stiffness, damping]` convertibles a GSAP con `motionSpring(k, c)` o a CSS `linear()` con `springLinear(k, c)`:

* **`press`:** `[400, 10]` (`--mk-ease-press`, `1.346s`)
* **`success`:** `[260, 18]` (`--mk-ease-success`, `0.779s`)
* **`dockPill`:** `[380, 30]` (seguimiento de píldora en docks)
* **`cursorFollow` / `cursorAppear`:** `[800, 35]` / `[500, 30]`
* **`bentoEnter` / `bentoRepel`:** `[60, 15]` / `[300, 25]`
* **`underlay` / `letters`:** `[300, 30]` / `[300, 10]`

### 5.3 Duraciones Base

* `--mk-dur-fast`: `0.25s` (colapsos, cierres rápidos, cambios de icono)
* `--mk-dur`: `0.45s` (indicadores, auto-resize, transiciones estándar)
* `--mk-dur-slow`: `0.70s` (apertura de diálogo morph, hojas y revelados)

---

## 6. Vocabulario de Microinteracciones (`src/motion/micro.ts`)

Todo componente nuevo reutiliza estas primitivas compartidas en lugar de reinventar animaciones aisladas:

| Primitiva | Comportamiento exacto | Cuándo usarla |
| :--- | :--- | :--- |
| **`press(el)`** | Comprime a `scaleX: 0.95, scaleY: 0.90` en `0.10s` (`power2.out`) y recupera a `1` en `0.50s` con `EASE.click`, limpiando `transform` al terminar. | Al hacer clic o tap en botones, chips, celdas, triggers y enlaces interactivos. |
| **`blurIn(targets, opts)`** | Entrada con desenfoque: `'rise'` (`y: -20, blur: 16px → 0`, `0.5s`), `'pop'` (`scale: 0.7, blur: 32px → 0`, `0.3s`, `EASE.pop`) o `'soft'` (`scale: 0.96, blur: 16px → 0`). | Apertura de menús, resultados de búsqueda (`command-search`), filas nuevas o popovers. |
| **`blurOut(targets, opts)`** | Salida hacia `'up'` (`y: -20`), `'left'` (`x: -64`) o `'down'` (`y: 24`) con `opacity: 0` y `blur(16px)` en `0.5s`. | Descartar notificaciones, eliminar elementos de lista o cerrar paneles. |
| **`collapse(el)`** | Pliega `height: 0`, `padding: 0`, `margin: 0`, `opacity: 0` y `blur(16px)` en `0.25s` (`power2.in`). | Eliminar una fila o cerrar una sección plegable. |
| **`rollDigits(el, text, dir)`** | Compara el texto anterior y el nuevo alineados a la derecha; solo los dígitos que cambian ruedan (`yPercent: ±100`, `blur(4px)`) con `EASE.signature`. | Contadores, precios, porcentajes en sliders, `stepper`, `quantity`, `stat-card` y `drag-ruler`. |
| **`slideIndicator(pill, target)`** | Desplaza y redimensiona el indicador activo (`x`, `y`, `width`, `height`) hasta el elemento seleccionado usando `EASE.swatch` (`0.45s`). | `tabs`, `segmented`, `toolbar`, `radio-group`, `nav` y `dock-pill`. |
| **`burst(origin, opts)`** | Anillo expansivo (`scale: 0.3 → 1.6`) + `7` pares de partículas radiales en `var(--mk-accent)` que se desvanecen y eliminan del DOM. | Confirmaciones (`like-button`, `star-rating`, `hold-confirm`, `add-to-cart`). |
| **`shake(el, distance)`** | Oscilación horizontal `[0, -4, 4, -4, 0]` px durante `0.5s` con `EASE.shake`. | Validación inválida en `input-otp`, `tag-input`, `filter-builder`, formularios o acciones bloqueadas. |
| **`ringPulse(el, color)`** | Pulso de `outlineWidth: 0 → 4px → 0` interno (`outlineOffset: -4px`) en `1.0s`. | Resaltar un elemento recién actualizado o localizado por navegación. |

---

## 7. Estándares de Componentes y Estados

Cada componente en `packages/motion-kit/src/components/<nombre>/` se compone de 5 archivos (`engine.ts`, `<nombre>.css`, `element.ts`, `react.tsx`, `README.md`) y cumple las siguientes reglas:

1. **Estados completos:**
   * **Inicial / Reposo (`idle`):** Superficie tonal neutra (`--mk-surface-1`..`3`), borde `--mk-outline-soft`.
   * **Hover:** Cambio inmediato de color/superficie o seguimiento con `gsap.quickTo` sin retraso de arranque.
   * **Press / Active:** Llamada a `press(el)` o resorte `--mk-ease-press`.
   * **Foco (`:focus-visible`):** Anillo claro de `2px solid var(--mk-accent)` con `outline-offset: 2px`.
   * **Seleccionado (`[aria-selected="true"]`, `[aria-current="page"]`, `[data-active]`):** Píldora o marcador con `--mk-accent` / `--mk-accent-soft` y transición con `EASE.swatch`.
   * **Deshabilitado (`disabled` / `[aria-disabled="true"]`):** `opacity: 0.45`, `pointer-events: none`, sin disparar animaciones ni callbacks.
   * **Vacío (`empty`) y Error (`error`):** Estado vacío informativo y estado de error con `--mk-error` / `--mk-error-soft` + `shake()`.
2. **Paridad de Consumo:**
   * **Vanilla Factory:** `create<Nombre>(root, options)` → devuelve `{ ..., destroy() }`.
   * **Custom Element:** `<mk-<nombre>>` registrado con `define<Nombre>()` o `defineElements()`.
   * **React:** `<Nombre />` en `@yewdiel21/motion-kit/react` con soporte controlado/no controlado y limpieza automática en `useEffect`.
3. **Movimiento Reducido (`prefers-reduced-motion: reduce`):**
   * Verificado mediante `reduced()` (`src/core/reduced.ts`).
   * Nunca desactiva la funcionalidad ni los callbacks (`onSelect`, `onChange`, `onOpenChange`); aplica el estado final de forma instantánea sin desplazamiento espacial ni partículas.

