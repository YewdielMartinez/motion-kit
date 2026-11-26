import { recipes } from './recipes.ts';

export const CURRENT_VERSION = '0.20.4';
/** The minor line whose additions carry the "Nuevo" badge. */
export const NEW_SINCE = CURRENT_VERSION.replace(/\.\d+$/, '.0');
/** True for anything added in the current minor line (0.20.0, 0.20.1…). */
export const isNew = (since?: string) => !!since && since.replace(/\.\d+$/, '') === CURRENT_VERSION.replace(/\.\d+$/, '');
export const NPM_PACKAGE = '@yewdiel21/motion-kit';
export const NPM_URL = `https://www.npmjs.com/package/${NPM_PACKAGE}/v/${CURRENT_VERSION}`;
export const REPO_URL = 'https://github.com/YewdielMartinez/motion-kit';
export const PORTFOLIO_URL = 'https://portfolio-14t2.vercel.app/';

export interface ReleaseInfo {
  version: string;
  date: string;
  isoDate: string;
  tag: 'patch' | 'minor' | 'initial';
  title: string;
  summary: string;
  highlights: string[];
  added: string[];
  updated?: string[];
  code?: { lang: string; title: string; snippet: string };
}

const bySince = (version: string) =>
  recipes
    .filter(recipe => recipe.since === version)
    .map(recipe => recipe.name)
    .sort((a, b) => a.localeCompare(b));

export const releases: ReleaseInfo[] = [
  {
    version: '0.20.4',
    date: '26 nov 2026',
    isoDate: '2026-11-26',
    tag: 'patch',
    title: 'Cierres sin copia y paneles grandes más ligeros',
    summary: 'Diálogos, menús y drawers se cierran animando el propio elemento, sin clonar el panel; aviso al terminar la animación y paneles laterales sin los efectos más caros por defecto.',
    highlights: [
      'El <dialog> se pliega él mismo, en la capa superior e ignorando la entrada, y se cierra de verdad al terminar, como el ModalHost de Melonmind. Sin copia del panel ni recorrido de hojas de estilo: en un panel de 600 filas con la CPU 4× más lenta, el clic de cerrar bloquea 40–100 ms en lugar de 537–641 ms, y la animación se ve. Si se vuelve a abrir a mitad del cierre, el cierre se detiene donde está.',
      'onAfterClose y el evento mk:after-close avisan cuando termina la animación de cierre (onClose y mk:closed siguen llegando al momento). En Dialog.Root, Menu.Root y Drawer.Root usan siempre la función más reciente.',
      'closeContent (blur, fade o none) y shared deciden qué hace el contenido al cerrar y si viaja el texto data-mk-shared; animateContent false ya no desenfoca el contenido al cerrar.',
      'placement side y los drawers vienen sin blur del fondo, sin blur del contenido y sin texto que viaja.',
      'Correcciones: destroy() ya no llama a onClose (en StrictMode el diálogo se cerraba solo); un diálogo reabierto antes del evento close nativo ya no queda como cerrado; backdropVeil trata blur(0px) como ninguno; abrir y cerrar ya no hacen que GSAP recalcule dos veces todo el panel para medirlo.',
    ],
    added: bySince('0.20.4'),
    updated: ['dialog', 'drawer', 'menu'],
    code: {
      lang: 'tsx',
      title: 'expediente-drawer.tsx',
      snippet: `<Dialog.Root open={open} onOpenChange={setOpen} placement="side" onAfterClose={() => setPatient(null)}>
  <Dialog.Content>{/* expediente */}</Dialog.Content>
</Dialog.Root>`,
    },
  },
  {
    version: '0.20.3',
    date: '26 nov 2026',
    isoDate: '2026-11-26',
    tag: 'patch',
    title: 'Cargas más ligeras, tests sin parches y menús que se anclan solos',
    summary: 'El paquete se reparte por rutas en la app, funciona en jsdom sin parchear matchMedia, y menú, diálogo, nav, steps y theme-picker corrigen lo que apareció al integrarlos en una app real.',
    highlights: [
      'Un archivo por módulo en dist: los motores ya no comparten un chunk de 1.2 MB, así que cada componente va en la ruta que lo usa (en una app de prueba con dos rutas, la carga inicial bajó de 508 kB a 199 kB). Los imports y los tipos no cambian.',
      'registerMotion() ya no falla en jsdom: si falta window.matchMedia, instala uno que no coincide con nada, y los tests de la app no necesitan parche.',
      'Menús y diálogos abiertos por código crecen desde el control pulsado justo antes (también en iOS, donde el toque no da el foco) o desde el que abrió el menú anterior; Menu.Root y Dialog.Root aceptan anchor. Un panel sin opciones enfoca el control elegido y en el teléfono el menú puede ocupar el ancho de la pantalla.',
      'nav: en el teléfono la barra va abajo aunque <nav> esté antes de <main>; pills deja sus acciones en el flujo; el dock se centra con márgenes automáticos; el espacio del rail resiste los resets de la app.',
      'steps: align="start" y las variables --mk-steps-align, -justify y -width para pasos dentro de una página.',
      'theme-picker: animateIn, apagado por defecto dentro de un <dialog>, para que el menú no repita la entrada de las bolas en cada apertura.',
      'like-button: el corazón se llena desde el centro y la explosión sale de él; tag-input, multi-select y la búsqueda de data-table ya no muestran el contorno cuadrado de foco de la página.',
    ],
    added: bySince('0.20.3'),
    updated: ['chat-background', 'data-table', 'dialog', 'like-button', 'menu', 'multi-select', 'nav', 'steps', 'tag-input', 'theme-picker'],
    code: {
      lang: 'tsx',
      title: 'options-menu.tsx',
      snippet: `const options = useRef<HTMLButtonElement>(null);

<Menu.Root open={open} onOpenChange={setOpen} anchor={options} closeOnSelect={false}>
  <Menu.Content aria-label="Apariencia"><ThemePicker /></Menu.Content>
</Menu.Root>`,
    },
  },
  {
    version: '0.20.2',
    date: '20 nov 2026',
    isoDate: '2026-11-20',
    tag: 'patch',
    title: 'Autoguardado, estados asíncronos, texto que viaja y tablas que se combinan',
    summary: 'Dos componentes nuevos, texto que viaja por palabras o letras al abrir un diálogo, data-table con reflow, deslizar y reordenar, muchos componentes configurables con variables CSS y correcciones de integración.',
    highlights: [
      'save-status es un indicador de autoguardado: cambios sin guardar, guardando con pulso, guardado con hora relativa que rueda y error con reintento; trae track() y schedule() para autoguardar.',
      'async-state une cargando, error con reintento, vacío y contenido con un fundido con blur y un alto que se desliza; run(promise) decide el estado solo.',
      'dialog: el texto con data-mk-shared viaja al diálogo partido en palabras o letras, o se funde con su versión grande (data-mk-shared-split, data-mk-shared-fade, sharedSplit).',
      'data-table pasa a tarjetas cuando no cabe (reflow, reflowAt), suma acciones por deslizamiento (rowActions) y filas reordenables con asa (reorderable, onReorder), y acepta celdas con otros componentes del kit.',
      'add-to-cart suma la variante dot (un punto, liso o con la imagen, vuela al carrito); ai-mascot estrena el personaje gelatina con seis paletas; chat-background trae variantes aurora, malla, puntos, cuadrícula y liso con presets.',
      'Configurables con tamaño, variante, textos y variables --mk-*: select, multi-select, tag-input, dialog, drawer, menu, data-table y más, con panel Personalizar en cada demo.',
      'Integración: CSS de recipes en dist/css/recipes, exports con extensión .css, paletas de temas como datos (palettes), FONTS_URL, LoadingButton con ref, ActivityFeed controlado, SlotText con props HTML y el paquete React ahora se recorta por componente (tree-shaking).',
    ],
    added: bySince('0.20.2'),
    updated: ['activity-feed', 'add-to-cart', 'ai-mascot', 'branch-nav', 'chat-background', 'command-search', 'data-table', 'dialog', 'drawer', 'like-button', 'loading-button', 'menu', 'multi-select', 'nav', 'popover', 'radio-group', 'select', 'slot-text', 'stepper', 'tag-input'],
    code: {
      lang: 'tsx',
      title: 'save-status.tsx',
      snippet: `import { AsyncState, SaveStatus } from '@yewdiel21/motion-kit/react';

<SaveStatus ref={status} />          // status.current.schedule(() => save(text))
<AsyncState ref={list}>{rows}</AsyncState> // list.current.run(fetchRows())`,
    },
  },
  {
    version: '0.20.1',
    date: '6 nov 2026',
    isoDate: '2026-11-06',
    tag: 'patch',
    title: 'Objetivo de cámara, barra ambiental, mascota de IA y botones que florecen',
    summary: 'Tres componentes nuevos y un modo bloom para fuse-button: el contenido nace del botón como un líquido.',
    highlights: [
      'lens-picker elige una opción girando el anillo de un objetivo: arco 3D con profundidad de campo, escala de marcas, inercia al soltar, teclado y vista previa con fundido.',
      'ambient-bar es una barra de pestañas flotante que toma la luz de lo que pasa por debajo (imagen, vídeo o lienzo), con píldora que se desliza y se arrastra, insignias y ocultación al hacer scroll.',
      'ai-mascot es un personaje blando que respira, parpadea, sigue el puntero con la mirada y cambia de ánimo (escucha, piensa, habla, feliz, error, duerme); al escribir se funde en tres puntos.',
      'fuse-button suma el modo bloom: fotos, personas u opciones salen del botón como un líquido, en pila, lista o rejilla, con progreso, éxito y acciones secundarias.',
      'El título de la navbar usa Slow Play, como el hero y el footer.',
    ],
    added: bySince('0.20.1'),
    updated: ['fuse-button'],
    code: {
      lang: 'tsx',
      title: 'lens-picker.tsx',
      snippet: `import { LensPicker } from '@yewdiel21/motion-kit/react';

<LensPicker options={['24 mm', '35 mm', '50 mm', '85 mm']} defaultValue="50 mm" />`,
    },
  },
  {
    version: '0.20.0',
    date: '6 nov 2026',
    isoDate: '2026-11-06',
    tag: 'minor',
    title: 'Cristal líquido, aura de voz, navegación orgánica y Personalizar',
    summary: 'Once componentes nuevos con la línea del kit, mejoras de Input OTP y Credit Card, correcciones en seis componentes y un panel Personalizar con tabla de props en la documentación.',
    highlights: [
      'liquid-glass refracta lo que hay detrás con un mapa de desplazamiento físico y brillo especular; glass-switch es un interruptor de cristal con pulgar líquido y variante sol/luna.',
      'Navegación: branch-nav (árbol con ramas que se dibujan), blob-nav (la selección salta como líquido) y magnify-dock (dock con magnificación al estilo escritorio).',
      'Acciones: slide-confirm (desliza para pagar), fuse-button (botones que se funden y se separan) y stretch-slider (slider elástico con resistencia y resorte).',
      'Superficies: glow-card (luz que sigue al puntero y enciende los bordes vecinos) y fade-content (aparición con blur al entrar en pantalla).',
      'voice-aura: un campo de color que sube desde el borde inferior y escucha (micrófono), piensa o habla (nivel de audio), con velocidad y expresividad; integrado en Chat.',
      'Input OTP cae a cada hueco con resorte y drena al fallar; al acertar se funde en una píldora del color del tema que pasa a verde con «Correcto». Un hueco lleno se selecciona entero para reemplazarlo o borrarlo. Credit Card identifica Visa, Mastercard, Amex y Discover con una ola de color de marca.',
      'Correcciones: hover-card se queda dentro del viewport y de cualquier contenedor que recorte, scroll-island no se pinta sobre un contenedor oculto, la barra indeterminada de progress queda en su pista, joined-cta deja espacios iguales, el pulgar de glass-switch sigue el valor al instante, un toaster dentro de un panel oculto sigue mostrando sus avisos y fit-text se reajusta cuando llega una fuente web.',
      'Cada página de componente puede incluir Personalizar (colores, tamaños y tiempos en vivo, Vanilla y React) y una tabla de props.',
    ],
    added: bySince('0.20.0'),
    updated: ['input-otp', 'credit-card', 'hover-card', 'scroll-island', 'progress', 'joined-cta', 'glass-switch', 'toast', 'fit-text'],
    code: {
      lang: 'tsx',
      title: 'slide-confirm.tsx',
      snippet: `import { SlideConfirm } from '@yewdiel21/motion-kit/react';

<SlideConfirm label="Desliza para pagar" onConfirm={() => pay()} />`,
    },
  },
  {
    version: '0.19.2',
    date: '4 nov 2026',
    isoDate: '2026-11-04',
    tag: 'patch',
    title: 'Cierre y panel lateral en móvil',
    summary: 'Parche de estabilidad para superficies modales y paneles laterales en el motor de diálogos.',
    highlights: [
      'ghostOf conserva data-mk-placement, data-mk-drawer y data-mk-variant en la copia inerte durante el cierre, manteniendo la altura real del panel lateral.',
      'La regla de pantalla completa bajo 680 px restablece inset: 0 para que placement="side" ocupe el viewport completo sin desplazamiento residual.',
      'Las hojas inferiores (sheet) y drawers laterales conservan sus márgenes, radios y gestos de arrastre.',
    ],
    added: bySince('0.19.2'),
    updated: ['dialog', 'drawer'],
  },
  {
    version: '0.19.1',
    date: '3 nov 2026',
    isoDate: '2026-11-03',
    tag: 'patch',
    title: 'Correcciones de píldora e isla de scroll',
    summary: 'Ajustes de geometría e interacción en pill-button y scroll-island.',
    highlights: [
      'pill-button: .mk-icon hereda los 18 px de su contenedor igual que un SVG, manteniendo la flecha centrada en hover, foco y pulsación.',
      'scroll-island: mide el ancho natural del contenido antes de limitarlo a la región desplazable; los títulos largos aplican elipsis sin recortar el porcentaje.',
      'La cápsula expandida de scroll-island conserva su estado al mover el puntero sobre la etiqueta central y permite arrastrar desde cualquier punto.',
    ],
    added: bySince('0.19.1'),
    updated: ['pill-button', 'scroll-island'],
  },
  {
    version: '0.19.0',
    date: '3 nov 2026',
    isoDate: '2026-11-03',
    tag: 'minor',
    title: 'Scroll Area con barra tonal y microinteracciones',
    summary: 'Nuevo componente scroll-area que reemplaza la barra del sistema por una píldora tonal manteniendo el desplazamiento nativo intacto.',
    highlights: [
      'En reposo muestra una píldora de 6 px al pasar el puntero o hacer scroll y se desvanece tras 0,9 s de inactividad.',
      'Al acercar el puntero a la barra aparece un carril tonal y el pulgar crece a 10 px con la curva swing (.38, .49, 0, 1.5).',
      'Al arrastrar se presiona con la curva click, toma el color de acento y sigue al puntero sin retardo.',
      'Bordes con máscara de fundido dinámica y botón opcional «Volver arriba» con entrada pop.',
      'Integrado automáticamente en Select, Dialog, Command Search, Code Block y Heatmap Chart.',
    ],
    added: bySince('0.19.0'),
    updated: ['select', 'dialog', 'command-search', 'code-block', 'heatmap-chart'],
    code: {
      lang: 'tsx',
      title: 'scroll-area.tsx',
      snippet: `import { ScrollArea } from '@yewdiel21/motion-kit/react';\n\n<ScrollArea style={{ height: 320 }} label="Notas de versión" backToTop>\n  <article>…</article>\n</ScrollArea>`,
    },
  },
  {
    version: '0.18.0',
    date: '1 nov 2026',
    isoDate: '2026-11-01',
    tag: 'minor',
    title: '15 componentes en la línea Melonmind / Stepbro',
    summary: 'Quince componentes nuevos de formularios, superficies y acciones con superficies tonales, acento contenido, pulsación elástica y cifras rodantes.',
    highlights: [
      'Formularios expresivos: stepper (horizontal, vertical, compact, dots), radio-group (pill, card, list), equalizer-slider, temperature-slider y rating-scale.',
      'Superficies y navegación: notification-stack, bento-grid, scroll-preview-dock y sticky-header.',
      'Movimiento y acciones: handwriting-text, particle-button, magnetize-button, badge-button, morphing-page-dots y not-found.',
      'Rediseño de wheel-picker con proyección cilíndrica 3D real (profundidad Y/Z, perspectiva e inercia táctil nativa).',
    ],
    added: bySince('0.18.0'),
    updated: ['wheel-picker', 'signature-pad', 'drilldown-menu', 'waveform-player', 'voice-message-bubble'],
    code: {
      lang: 'tsx',
      title: 'forms-018.tsx',
      snippet: `import { Stepper, RadioGroup, TemperatureSlider } from '@yewdiel21/motion-kit/react';\n\n<Stepper items={[{ label: 'Detalles' }, { label: 'Revisión' }]} variant="compact" />\n<RadioGroup name="plan" items={[{ value: 'solo', label: 'Personal' }, { value: 'team', label: 'Equipo' }]} />\n<TemperatureSlider name="temperature" defaultValue={22} min={16} max={30} />`,
    },
  },
  {
    version: '0.17.0',
    date: '31 oct 2026',
    isoDate: '2026-10-31',
    tag: 'minor',
    title: 'Audio, firma manuscrita, menús multinivel y rueda 3D',
    summary: 'Cinco componentes interactivos con soporte completo de puntero, teclado, formularios nativos y exportación.',
    highlights: [
      'signature-pad: trazo con ratón, lápiz o tacto, deshacer/rehacer y exportación limpia en SVG y PNG transparente.',
      'waveform-player y voice-message-bubble: reproducción de audio real, búsqueda en la onda, velocidad de reproducción y estados de entrega.',
      'drilldown-menu: navegación jerárquica animada con migas de pan, altura adaptable y soporte completo de teclado.',
      'wheel-picker: selector de tambor giratorio sincronizado con formularios nativos.',
    ],
    added: bySince('0.17.0'),
  },
  {
    version: '0.16.0',
    date: '31 oct 2026',
    isoDate: '2026-10-31',
    tag: 'minor',
    title: 'Estilos de barras en Chart, RadialChart segmentado y comercio',
    summary: 'Ampliación visual para gráficas de series, medidores radiales y controles de compra y lectura.',
    highlights: [
      'chart: barras en píldora, carriles de capacidad, rellenos spotlight/degradado, cápsulas apiladas y curvas suaves para bandas de rango.',
      'radial-chart: indicadores segmentados y centro con porcentaje animado.',
      'add-to-cart y scroll-island: sincronización de cantidades controladas y carril persistente de lectura.',
    ],
    added: bySince('0.16.0'),
    updated: ['chart', 'radial-chart', 'add-to-cart', 'scroll-island'],
  },
  {
    version: '0.15.0',
    date: '31 oct 2026',
    isoDate: '2026-10-31',
    tag: 'minor',
    title: 'Controles elásticos, selector de menú y familia de gráficos',
    summary: 'Trece componentes nuevos entre controles con física elástica y visualizaciones de datos accesibles en SVG.',
    highlights: [
      'Controles interactivos: select (abre el menú animado del kit sincronizado con <select>), pill-button, toolbar con gota elástica, bidirectional-slider, orbit-menu, add-to-cart, scroll-island y voice-dots.',
      'Gráficos accesibles: pie-chart, radar-chart, radial-chart, sankey-chart y heatmap-chart con tablas semánticas y navegación por teclado.',
    ],
    added: bySince('0.15.0'),
  },
  {
    version: '0.14.0',
    date: '30 oct 2026',
    isoDate: '2026-10-30',
    tag: 'minor',
    title: '22 componentes de aplicación, tablas, árboles y paneles',
    summary: 'Colección completa para aplicaciones ricas en datos: superposiciones posicionadas, estructuras jerárquicas, tablas editables y editor de texto.',
    highlights: [
      'Superposiciones y feedback: tooltip con flecha dinámica, popover anclado con morph, loading-button, empty-state e indicador animado en breadcrumb.',
      'Datos y entradas avanzadas: stat-card, chart-tooltip, multi-select, tag-input, date-time-picker y filter-builder.',
      'Estructuras y vistas: timeline, activity-feed, tree-view, file-explorer, json-viewer, virtual-list, resizable-panel, split-view, data-table, editable-table y rich-text-editor.',
    ],
    added: bySince('0.14.0'),
  },
  {
    version: '0.13.0',
    date: '29 oct 2026',
    isoDate: '2026-10-29',
    tag: 'minor',
    title: 'Selectores de color, hora segmentada y rangos de fecha',
    summary: 'Siete controles de entrada de precisión con lupa cromática, dígitos rodantes y calendarios de rango.',
    highlights: [
      'Familia de color: color-slider, color-area, color-field (con validación y sacudida en error) y color-picker.',
      'Tiempo y fechas: time-field con dígitos rodantes, range-calendar de uno o dos meses y date-range-picker con presets.',
    ],
    added: bySince('0.13.0'),
  },
  {
    version: '0.12.0',
    date: '28 oct 2026',
    isoDate: '2026-10-28',
    tag: 'minor',
    title: 'Microinteracciones y ayudantes de movimiento',
    summary: 'Diez componentes de microinteracción y exportación de las primitivas press, blurIn, blurOut, collapse, shake, ringPulse, burst y rollDigits.',
    highlights: [
      'Componentes: command-search (⌘K con morph desde el buscador), credit-card 3D, hold-confirm, image-preview, like-button, notification-bell, password-strength, scratch-card, star-rating y swipe-actions.',
      'Nuevas curvas en EASE: click, playful, pop, wipe y shake.',
    ],
    added: bySince('0.12.0'),
  },
  {
    version: '0.11.0',
    date: '26 oct 2026',
    isoDate: '2026-10-26',
    tag: 'minor',
    title: 'Componentes cotidianos, bloques de código y gráfica base',
    summary: 'Diez piezas esenciales de interfaz con resaltado de sintaxis sin dependencias, cajones laterales y carga progresiva.',
    highlights: [
      'attachment, skeleton, questionnaire, code-block (resaltado propio y copia segura), context-menu, drawer, link-preview, progress, range-slider y chart.',
    ],
    added: bySince('0.11.0'),
  },
  {
    version: '0.10.0',
    date: '24 oct 2026',
    isoDate: '2026-10-24',
    tag: 'minor',
    title: 'Calendario, reservas, docks y recetas editoriales',
    summary: 'Diecinueve entradas entre componentes de reserva y recetas de inspiración editorial y cinematográfica.',
    highlights: [
      'Componentes: calendar, slot-picker, quantity, pagination, hover-card, input-otp, studio-dock y trailer.',
      'Recetas: action-button, editorial-reveal, film-hero, font-cycle, image-zoom, joined-cta, local-clock, scroll-dock, sticker, thumbnail-nav y weight-hover.',
    ],
    added: bySince('0.10.0'),
  },
  {
    version: '0.9.0',
    date: '18 oct 2026',
    isoDate: '2026-10-18',
    tag: 'minor',
    title: 'Efectos WebGL y shaders con degradación elegante',
    summary: 'Punto de entrada @yewdiel21/motion-kit/gl para efectos de partículas, mezcla líquida, matcap y grano.',
    highlights: [
      'Nuevos efectos en /gl: liquid-blend, matcap, shader-grain y shader-blur.',
      'Publicación oficial en npm bajo el scope @yewdiel21/motion-kit.',
    ],
    added: bySince('0.9.0'),
  },
  {
    version: '0.8.0',
    date: '18 oct 2026',
    isoDate: '2026-10-18',
    tag: 'minor',
    title: 'Carretes infinitos, reglas de arrastre y menús imantados',
    summary: 'Seis recetas de física e interacción espacial.',
    highlights: [
      'Recetas añadidas: ticket-menu, infinite-reel, repel-bento, rotator, drag-ruler y dock-pill.',
    ],
    added: bySince('0.8.0'),
  },
  {
    version: '0.7.0',
    date: '17 oct 2026',
    isoDate: '2026-10-17',
    tag: 'minor',
    title: 'Islas dinámicas, muelles de tarjetas y partículas WebGL',
    summary: 'Cinco componentes y recetas de superficie expansiva y tipografía al scroll.',
    highlights: [
      'Entradas añadidas: island, card-dock, snap-strip, fill-text y particle-hero.',
    ],
    added: bySince('0.7.0'),
  },
  {
    version: '0.6.0',
    date: '17 oct 2026',
    isoDate: '2026-10-17',
    tag: 'minor',
    title: 'Tipografía cinética, paralaje y cursores',
    summary: 'Diez recetas para texto en movimiento, rejillas con profundidad y seguimiento de puntero.',
    highlights: [
      'Recetas añadidas: mask-text, cascade, text-roll, letters, parallax, depth-grid, frame-zoom, contrast, marquee y cursor.',
    ],
    added: bySince('0.6.0'),
  },
  {
    version: '0.5.0',
    date: '17 oct 2026',
    isoDate: '2026-10-17',
    tag: 'minor',
    title: 'Efectos CSS, cristal esmerilado y confeti',
    summary: 'Utilidades CSS y funciones imperativas para brillo de carga, texto animado, frost, flotación, grano y confeti.',
    highlights: [
      'Entrada effects con clases .mk-anim-*, .mk-frost, .mk-grain y funciones confetti(), burst() y shake().',
    ],
    added: bySince('0.5.0'),
  },
  {
    version: '0.4.0',
    date: '17 oct 2026',
    isoDate: '2026-10-17',
    tag: 'minor',
    title: 'Chat expresivo, listas ordenables, navegación y pasos',
    summary: 'Cinco componentes de flujo conversacional, reordenación FLIP y asistentes paso a paso.',
    highlights: [
      'Componentes añadidos: chat, chat-background, sortable, nav y steps.',
    ],
    added: bySince('0.4.0'),
  },
  {
    version: '0.3.0',
    date: '17 oct 2026',
    isoDate: '2026-10-17',
    tag: 'minor',
    title: 'Superficies modales: Dialog, Menu y Toast',
    summary: 'Motor de diálogos con morph desde el botón disparador, menús flotantes y notificaciones apiladas.',
    highlights: [
      'Componentes añadidos: dialog (variantes morph, liquid, sheet y ventana flotante), menu y toast.',
    ],
    added: bySince('0.3.0'),
  },
  {
    version: '0.2.0',
    date: '16 oct 2026',
    isoDate: '2026-10-16',
    tag: 'minor',
    title: 'Sistema de 19 temas Material 3, controles CSS y pestañas',
    summary: 'Tokens semánticos --mk-*, 19 paletas claro/oscuro (incluido OLED), controles base y nuevas recetas.',
    highlights: [
      'Entradas añadidas: tabs, counter, details, reveal, reflow, slot-text, controls y theme-picker.',
    ],
    added: bySince('0.2.0'),
  },
  {
    version: '0.1.0',
    date: '16 oct 2026',
    isoDate: '2026-10-16',
    tag: 'initial',
    title: 'Lanzamiento inicial de Motion Kit',
    summary: 'Núcleo de resortes, curvas GSAP registradas, autoInit declarativo, hooks de React, CLI de copia y primeras diez recetas.',
    highlights: [
      'Recetas iniciales: spring-cards, curved-carousel, pile, words, flow, pop, fit-text, stretch-footer, radial-menu y pill.',
    ],
    added: bySince('0.1.0'),
  },
];

