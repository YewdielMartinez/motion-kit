# controls

Controles en CSS puro sobre la capa `--mk-*` de los tokens (cambian con el tema). Funcionan en HTML/Astro y React sin JavaScript.

## Botón

```html
<button class="mk-button">Guardar</button>
<button class="mk-button mk-button--primary">Crear</button>
<button class="mk-button mk-button--tonal mk-button--sm">Filtrar</button>
<button class="mk-button mk-button--outlined">Cancelar</button>
<button class="mk-button mk-button--text">Ver más</button>
<button class="mk-button mk-button--icon" aria-label="Ajustes"><span class="mk-icon">settings</span></button>
```

Variables: `--mk-button-bg`, `--mk-button-fg`, `--mk-button-height` (40), `--mk-button-padding` (24), `--mk-button-radius` (cápsula). Capa de estado Material: 8 % al pasar el ratón, 10 % con foco o pulsado.

## Campo

```html
<label class="mk-field">
  <span class="mk-field__label">Nombre</span>
  <input placeholder="Proyecto nuevo">
  <span class="mk-field__hint">Máximo 40 caracteres</span>
</label>
```

Vale para `input`, `textarea` y `select`. `aria-invalid="true"` lo pinta con `error-container` y la ayuda en `error`. Variables: `--mk-field-bg`, `--mk-field-radius`.

## Switch y checkbox

```html
<input type="checkbox" role="switch" class="mk-switch" aria-label="Notificaciones">
<label><input type="checkbox" class="mk-checkbox"> Recordarme</label>
```

## Chip

```html
<button class="mk-chip mk-chip--filter" aria-pressed="true">Hoy</button>
<span class="mk-chip mk-chip--input">Diseño <button class="mk-chip__remove" aria-label="Quitar">×</button></span>
```

## Segmentado

```html
<div class="mk-segmented" data-mk="tabs">
  <button data-mk-tab aria-selected="true">Día</button>
  <button data-mk-tab>Semana</button>
  <span data-mk-indicator></span>
</div>
```

El indicador lo mueve la receta `tabs`.

## Icono

```html
<span class="mk-icon">home</span>
<span class="mk-icon mk-icon--fill">favorite</span>
```

Necesita la fuente Material Symbols Rounded (`@yewdiel21/motion-kit/css/fonts`). `--mk-icon-fill` (0–1) y `--mk-icon-weight` controlan los ejes.

## Cristal

```html
<button class="mk-button mk-glass">Copiar email</button>

<!-- con la sombra de gradiente -->
<button class="mk-button mk-glass">
  <span class="mk-glass__shadow" aria-hidden="true"></span>
  Copiar email
</button>

<span class="mk-chip mk-glass">Shipped</span>
```

El cristal en un solo elemento, sin JS: superficie translúcida con `backdrop-filter: blur(4px)` y sombras interiores; un aro óptico (`::before`, degradado cónico enmascarado al borde) que gira de −75° a −125° al pasar el ratón (0.5 s); un brillo especular (`::after`, `mix-blend-mode: screen`) que se desliza al pasar y se inclina al presionar (0.5 s `cubic-bezier(.25,1,.5,1)`). Al pasar, el blur casi desaparece y la sombra se ajusta (0.4 s). Al presionar, `scale(.95)` con un resorte 400/10 (en CSS con `linear()`: `--mk-ease-press`, `--mk-dur-press`).

- Funciona en cualquier elemento: botón, enlace, chip. Necesita algo detrás (foto, color, degradado) para que se note el cristal.
- Claro u oscuro según el `color-scheme` del tema (`light-dark()`).
- `<span class="mk-glass__shadow">` añade la sombra de gradiente bajo el botón. La sombra se coloca dentro de la superficie y una máscara deja ver solo su parte inferior.
- Sin `backdrop-filter`, el fondo pasa a ser casi opaco.
- Variables: `--mk-glass-blur` (4px), `--mk-glass-border` (ancho del aro), `--mk-glass-tint` (color del brillo), `--mk-glass-fg` (texto; por defecto `#121212` en claro y blanco en oscuro).
- Comprueba el contraste del texto sobre fondos claros, oscuros y fotos: el blur no sustituye a un color legible.

## Hamburguesa

```html
<button class="mk-burger" aria-expanded="false" aria-label="Menú"><span></span><span></span><span></span></button>
```

Tres líneas que se pliegan en una X cuando `aria-expanded="true"`: las de fuera giran ±45° y se acortan a .8, la del centro desaparece; 1.1 s con la curva `cubic-bezier(.19,1,.22,1)` y 50 ms de desfase. Cambia `aria-expanded` tu app (o el menú que abre). Siempre con `aria-label`. Variables: `--mk-burger-size` (24px), `--mk-burger-line` (1.5px), `--mk-burger-gap` (5px).

## Botón con texto que rueda

```html
<button class="mk-button mk-button--roll">
  <span class="mk-roll" data-text="Explorar">Explorar</span>
  <span class="mk-roll__arrow"><span class="mk-icon" data-icon="arrow_forward">arrow_forward</span></span>
</button>
```

Al pasar el ratón, el texto sube (−150 %) y entra su copia (`data-text`), la flecha sale por la derecha y entra su copia (`data-icon`), y el botón se rellena con el color del texto (0.8 s, `--mk-ease-quint`, el texto 0.1 s después). En pantallas táctiles no cambia. Con movimiento reducido solo cambia el color.

## Estado

```html
<a class="mk-status" href="#contacto">
  <span class="mk-status__dot"></span>
  <span>Disponible para proyectos</span>
  <span class="mk-status__sep" aria-hidden="true"></span>
  <span class="mk-status__muted">Agenda una llamada</span>
  <span class="mk-icon" aria-hidden="true">arrow_forward</span>
</a>
```

La píldora de DOVV Studio: superficie, borde suave y sombra. Si es enlace o botón, al pasar el ratón sube 1 px, crece su sombra y la flecha avanza 2 px (0.3 s). El punto verde tiene un halo que late (opacidad .6 → 0 y escala 1 → 2.6, 1.6 s `ease-out`, sin fin). Variantes `.mk-status__dot--busy` (ámbar) y `--off` (sin pulso); color propio con `--mk-status-color`. El punto funciona solo, fuera de la píldora. La píldora no parte líneas; en pantallas de 480 px o menos oculta `__sep` y `__muted`, así que pon lo esencial fuera de `__muted`.

## Squash y vibración

- `.mk-button` se aplasta un instante al recibir el foco por puntero (`scaleX(.95) scaleY(.9)`, 0.5 s `cubic-bezier(.37,1.42,.37,1)`). El foco de teclado no produce rebote.
- Un campo `.mk-field` vibra (±5 px, 0.3 s) cada vez que pasa a `aria-invalid="true"`.

Todos quitan sus transiciones con `prefers-reduced-motion: reduce`.
