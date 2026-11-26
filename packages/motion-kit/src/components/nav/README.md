# nav

Navegación con siete estilos de escritorio y una sola barra de cristal en el móvil (< 680 px), dentro de una cáscara de app (`.mk-shell`).

| Estilo | Cómo se ve |
|---|---|
| `sidebar` | Barra lateral con borde; la página actual en una píldora rellena |
| `pills` | Píldoras de texto centradas que se ensanchan al pasar y al estar activas (padding con resorte, 0.3 s `cubic(.38,.49,0,1.5)`) |
| `dock` | Barra flotante de cristal centrada abajo; el botón activo se ensancha a 80 px |
| `card` | La vista es una tarjeta sobre la cáscara tintada; la página actual es un chip blanco |
| `rail` | Riel de botones redondos de 56 px; el activo se cuadra (radio 0.3 s `cubic(.38,.49,0,2)`) |
| `wash` | Barra lateral suave con un lavado primario en la página actual |
| `magnify` | Palabras grandes; la que tiene el ratón y sus vecinas crecen como un dock (1.2 / 1.09 / 1.03) |

Los nombres anteriores a la 0.15 (`clasica`, `bonita`, `guapa`, `tasks`, `melon`, `tunnel`) siguen funcionando: el motor los convierte en `sidebar`, `pills`, `card`, `rail`, `wash` y `magnify` (`NAV_STYLE_ALIASES`, `toNavStyle()`); en el marcado escrito usa ya la clase nueva para que se vea bien antes del JS.

`accent` pinta la página actual en primary-container. Al cambiar de página el icono se rellena (`mk-nav-icon`, 125 ms, `FILL 0 → 1`, para fuentes de iconos como Material Symbols). Con `reveal`, al arrancar la cáscara se descubre desde el primer botón (`revealFrom`).

## HTML / Astro

```html
<div class="mk-shell" style="height: 100dvh">
  <main class="mk-shell__view">
    <header class="mk-shell__header"><h1 class="mk-shell__title">Inicio</h1></header>
    …
  </main>
  <mk-nav class="mk-nav mk-nav--pills" nav-style="pills" storage-key="mi-app-nav">
    <div class="mk-nav__buttons">
      <a class="mk-nav__button" href="/" aria-current="page"><svg class="mk-nav__icon">…</svg><span class="mk-nav__name">Inicio</span></a>
      <a class="mk-nav__button" href="/movimientos"><svg class="mk-nav__icon">…</svg><span class="mk-nav__name">Movimientos</span></a>
    </div>
    <div class="mk-nav__actions">
      <button class="mk-nav__button mk-nav__button--action" type="button"><svg class="mk-nav__icon">…</svg><span class="mk-nav__name">Opciones</span></button>
    </div>
  </mk-nav>
</div>

<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-nav']);
  document.querySelector('mk-nav').setStyle('dock');
</script>
```

Escribe la clase `mk-nav--<estilo>` en el marcado para que se vea bien antes de que cargue el JS. Sin custom element: `createNav(document.querySelector('.mk-nav'), opciones)` sobre un `<nav>`.

Partes: `.mk-nav__button--first` (botón de arriba: cuenta, espacio de trabajo), `.mk-nav__buttons`, `.mk-nav__actions` (`.mk-nav__button--action`), `.mk-nav__options` + `.mk-nav__label` (bloque extra que solo muestran sidebar, card, wash y magnify), `.mk-nav__icon`, `.mk-nav__name`, `data-mk-hide-mobile` (se esconde en el móvil). Vista: `.mk-shell__view`, `.mk-shell__header`, `.mk-shell__title`, `.mk-shell__content` (cada estilo ajusta su cabecera).

## React

```tsx
const [page, setPage] = useState('home');

<div className="mk-shell" style={{ height: '100dvh' }}>
  <main className="mk-shell__view">…</main>
  <Nav
    navStyle="rail"
    items={[
      { value: 'home', label: 'Inicio', icon: <HomeIcon /> },
      { value: 'movements', label: 'Movimientos', icon: <RowsIcon /> },
    ]}
    active={page}
    onSelect={(value) => setPage(value)}
  />
</div>
```

`first` y `actions` aceptan tus botones (`className="mk-nav__button mk-nav__button--first"` / `--action`). Con `href` el item es un enlace.

`dividers={false}` quita las líneas divisorias (sidebar, wash, magnify y la del primer botón). `user` añade al final de las acciones una ficha de usuario:

```tsx
<Nav items={pages} user={{ name: 'Ana Ruiz', sublabel: 'Administradora', avatar: '/ana.jpg', onClick: openProfile }} />
```

`NavUser`: `name`, `sublabel?`, `avatar?` (URL; sin ella, iniciales), `initials?`, `href?`, `label?` (nombre accesible), `onClick?`. `<NavUserChip {...user} />` la pinta suelta dentro de `actions` si quieres colocarla tú.

## Ficha de usuario

```html
<div class="mk-nav__actions">
  <button class="mk-nav__button mk-nav__button--action mk-nav__user" type="button" aria-label="Ana Ruiz, Administradora">
    <span class="mk-nav__avatar" aria-hidden="true">AR</span> <!-- o <img src="…" alt=""> -->
    <span class="mk-nav__name"><span class="mk-nav__user-name">Ana Ruiz</span><span class="mk-nav__sublabel">Administradora</span></span>
  </button>
</div>
```

En sidebar, card, wash, magnify y pills se ve avatar + nombre + segunda línea (con `…` si no cabe). En rail, dock y el móvil queda solo el avatar (40 / 48 px) y el nombre pasa a `title` (el motor lo pone si falta) y al nombre accesible. Al pasar, el avatar se rodea de un anillo; al pulsar, se encoge.

## API

`createNav(root, { style, accent, dividers, reveal, storageKey, labels: { nav }, onSelect })` → `{ select(índice | valor), setStyle(nombre), setAccent(on), setDividers(on), index, style, items, destroy }`.

- `dividers` (true por defecto): con `false` la raíz lleva `data-mk-dividers="false"` y las líneas se vuelven transparentes (sin mover nada). En HTML: `<mk-nav dividers="false">` o `data-mk-dividers="false"` en el marcado.

- Al hacer clic se emite `mk:navigate` (cancelable; `detail`: `index`, `value`, `item`, `originalEvent`). Para una SPA, llama `event.detail.originalEvent.preventDefault()` y navega con tu router.
- `select()` solo marca la página actual (sin evento): úsalo para seguir a tu router.
- `storageKey` guarda el estilo elegido en `localStorage`.
- `NAV_STYLES` lista los siete nombres.

## Variables CSS

Escríbelas en `.mk-shell` para que lleguen también a la vista (sus divisores).

| Variable | Por defecto | Qué controla |
|---|---|---|
| `--mk-nav-width` | 270px | Ancho mínimo de sidebar, card, wash y magnify. |
| `--mk-nav-item-height` | 40px | Alto de los botones en sidebar, card, wash y magnify. |
| `--mk-nav-item-radius` | 12px | Radio de esos botones. |
| `--mk-nav-color` | `outline` | Texto en reposo. |
| `--mk-nav-icon-size` | 24px (16px en card y wash con acento) | Iconos. |
| `--mk-nav-divider` | `surface-container` | Color de las líneas divisorias. |
| `--mk-nav-avatar-size` | 32px | Avatar de la ficha de usuario expandida. |
| `--mk-nav-avatar-size-compact` | 40px rail, 48px dock y móvil | Avatar cuando solo se ve él. |
| `--mk-nav-avatar-bg` / `--mk-nav-avatar-color` | `secondary-container` / `on-secondary-container` | Fondo y texto de las iniciales. |
| `--mk-nav-user-height` | 52px | Alto mínimo de la ficha expandida. |
| `--mk-nav-rail-gap` | 8px | Espacio entre los botones del riel. |

En el riel el botón `--first` muestra su icono (o avatar); el dock se centra solo dentro de un `.mk-shell` en columna (`align-self: center`).

El resto de colores sale de los roles Material (`surface-container-*`, `primary-container`, `tertiary-container`…).

## Orden en el marcado

`<nav>` puede ir antes o después de `<main class="mk-shell__view">`: en escritorio el nav se coloca primero (y el dock abajo) y en el teléfono la barra va siempre abajo. En pills las acciones van al final del nav, en el flujo, y la lista se centra en el espacio que queda. El dock se centra con márgenes automáticos aunque el shell no sea una columna flex.

## Accesibilidad

Un `<nav>` con `aria-label` ("Principal" por defecto); la página actual lleva `aria-current="page"`. Cuando un estilo esconde el texto (dock, tasks, móvil) solo lo oculta a la vista: el botón conserva su nombre para lectores de pantalla. Foco visible en cada botón. Con movimiento reducido no hay transiciones ni revelado.
