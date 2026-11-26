# menu

El menú "Opciones": un panel translúcido que crece desde su botón (el mismo motor del diálogo, anclado y sin velo) y cuyas opciones entran escalonadas desde 90 % con blur 4 px, de la última a la primera, 0.35 s, 40 ms entre opciones, tras 0.1 s. Un clic fuera o Escape lo cierra; flechas, Inicio y Fin mueven el foco.

## HTML / Astro

```html
<button class="mk-button mk-button--icon" data-mk-open="opciones" aria-label="Opciones">
  <span class="mk-icon">more_vert</span>
</button>

<mk-menu id="opciones" label="Opciones">
  <button data-mk-item data-mk-value="apariencia"><span class="mk-icon">palette</span>Apariencia</button>
  <button data-mk-item data-mk-value="ajustes"><span class="mk-icon">settings</span>Ajustes</button>
  <hr data-mk-separator />
  <button data-mk-item data-mk-value="salir"><span class="mk-icon">logout</span>Cerrar sesión</button>
</mk-menu>

<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-menu']);
  document.addEventListener('mk:select', (event) => console.log(event.detail.value));
</script>
```

Sobre tu propio `<dialog class="mk-dialog mk-menu">`: `createMenu(dialog, opciones)`.

## React

```tsx
<Menu.Root onSelect={(value) => run(value)}>
  <Menu.Trigger className="mk-button mk-button--icon" aria-label="Opciones">⋮</Menu.Trigger>
  <Menu.Content aria-label="Opciones">
    <Menu.Item value="apariencia">Apariencia</Menu.Item>
    <Menu.Separator />
    <Menu.Item value="salir">Cerrar sesión</Menu.Item>
  </Menu.Content>
</Menu.Root>
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `closeOnSelect` | `keep-open` | `true` | Cerrar al elegir |
| `placement` | `placement` | `'bottom-start'` | Lado y alineación junto al botón (`top-end`, `bottom-end`, `right-start`…). Pasa al lado opuesto si no cabe y se ajusta a 8 px del borde de la ventana visible (sin la barra de scroll) y de los ancestros que recortan; se vuelve a medir cuando cambian sus opciones, al hacer scroll y al redimensionar. |
| `onSelect` | evento `mk:select` | — | `(value, item)`; `value` = `data-mk-value` o el texto |
| `variant` | `variant` | `'morph'` | `'liquid'` |
| `density` | `density` · prop de `Menu.Content` | `'comfortable'` | `'compact'` deja las opciones en 36 px (48 por defecto). Cambia en vivo, sin cerrar el menú |
| `label` | `label` | — | Nombre accesible del menú; cambia en vivo |
| `labels`, `triggers`, `onOpen`, `onClose` | | | Como en `dialog` |

### Abrir sin Trigger

Con `open` controlado por código (otro menú que abre un segundo panel, un atajo), el menú crece desde el control que se pulsó justo antes (menos de 1 s), aunque el toque no le diera el foco (Safari en iOS); si ese control estaba dentro de un panel que ya se cerró, desde el control que abrió ese panel; si no, desde el que tiene el foco. Para fijarlo, pasa `anchor` (una ref o el elemento) a `Menu.Root`:

```tsx
const options = useRef<HTMLButtonElement>(null);
<Menu.Root open={open} onOpenChange={setOpen} anchor={options} closeOnSelect={false}>
  <Menu.Content aria-label="Apariencia"><ThemePicker /></Menu.Content>
</Menu.Root>
```

Un panel sin `Menu.Item` (bolas de color, radios, un control segmentado) recibe el foco en el control elegido (`aria-pressed`, `aria-checked`, `aria-selected` o `:checked`) o, si no hay, en el primero que acepta foco. En el teléfono el menú puede ocupar hasta el ancho de la pantalla menos 16 px por lado (`--mk-menu-max-width`); en escritorio sigue en 320 px.

## Partes

`[data-mk-item]` (opción), `[data-mk-separator]` (línea), `[data-mk-label]` (título de grupo).

## Personalización

Cada variable se lee donde se usa, con el valor de siempre como respaldo: vale puesta en `<mk-menu>`, en cualquier ancestro, en `:root` o en el `<dialog>`, y llega a la copia que se pliega al cerrar. También valen las de [dialog](../dialog/README.md) que el menú no redefine (`--mk-dialog-scrim-*`, `--mk-dialog-border`).

| Variable | Por defecto | Qué cambia |
|---|---|---|
| `--mk-menu-bg` | `--mk-surface-3` al 78 % | Superficie translúcida |
| `--mk-menu-radius` | 28px | Radio del panel |
| `--mk-menu-shadow` | `0 16px 48px -12px rgb(0 0 0 / .35)` | Sombra |
| `--mk-menu-blur` | 24px | Desenfoque del cristal |
| `--mk-menu-padding` | 8px | Relleno del panel |
| `--mk-menu-min-width`, `--mk-menu-max-width` | 220px, `min(320px, 100vw − 32px)` | Ancho |
| `--mk-menu-color` | `--mk-text` | Texto de las opciones |
| `--mk-menu-font-size`, `--mk-menu-font-weight` | `label-large` | Tipografía de las opciones |
| `--mk-menu-item-height` | 48px (36px en `compact`) | Altura mínima de cada opción |
| `--mk-menu-item-radius` | 20px | Radio de la píldora de cada opción |
| `--mk-menu-item-padding` | 16px (12px en `compact`) | Relleno horizontal de las opciones |
| `--mk-menu-item-gap` | 12px | Espacio entre icono y texto |
| `--mk-menu-hover` | `--mk-text` al 8 % | Fondo de la opción señalada o con foco |
| `--mk-menu-focus` | `--mk-accent` | Anillo de foco |
| `--mk-menu-icon`, `--mk-menu-icon-size` | `--mk-muted`, 20px | Iconos |
| `--mk-menu-divider` | `--mk-outline-soft` | Separadores |
| `--mk-menu-label-color` | `--mk-muted` | Títulos de grupo (`[data-mk-label]`) |

## Accesibilidad

`role="menu"` y `role="menuitem"`; foco en la primera opción al abrir y de vuelta al botón al cerrar. Con movimiento reducido aparece sin animar.

## Presentación boleto (v0.8)

`createMenu(dialog, { ticket: true })`, `createTicketMenu(dialog)`, `<mk-menu ticket>` o `<Menu.Root ticket>` aplican la presentación. El motor conserva foco, teclado, Escape y selección. Apertura recortada .9 s; contenido desde 150%, 1.1 s con stagger .02. La receta `ticket-menu` tiene su propia página en el playground.

