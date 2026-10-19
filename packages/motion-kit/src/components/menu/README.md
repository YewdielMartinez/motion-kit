# menu

El menú "Opciones" de Stepbro: un panel translúcido que crece desde su botón (el mismo motor del diálogo, anclado y sin velo) y cuyas opciones entran escalonadas desde 90 % con blur 4 px, de la última a la primera, 0.35 s, 40 ms entre opciones, tras 0.1 s. Un clic fuera o Escape lo cierra; flechas, Inicio y Fin mueven el foco.

Origen: Stepbro NavMenu (abre con ModalHost `absolute`, sin backdrop, superficie translúcida; `nav-menu-enter` en el kit). Su código usa el mismo plegado de 0.5 s que los diálogos; el screencast en vivo de Stepbro midió menos (abre 175 → 364 ms, cierra 66 → 182 ms) que `pnpm timings` aquí (≈ 585 / 510 ms); lo más probable es que su comparación de frames no registrara la cascada pequeña de las opciones ni la cola del plegado.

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
| `onSelect` | evento `mk:select` | — | `(value, item)`; `value` = `data-mk-value` o el texto |
| `variant` | `variant` | `'morph'` | `'liquid'` |
| `labels`, `triggers`, `onOpen`, `onClose` | | | Como en `dialog` |

## Partes

`[data-mk-item]` (opción), `[data-mk-separator]` (línea), `[data-mk-label]` (título de grupo).

## Variables CSS

`--mk-menu-bg` (surface-3 al 78 %), `--mk-menu-radius` (28px), `--mk-menu-item-radius` (20px).

## Accesibilidad

`role="menu"` y `role="menuitem"`; foco en la primera opción al abrir y de vuelta al botón al cerrar. Con movimiento reducido aparece sin animar.

## Presentación boleto (v0.8)

`createMenu(dialog, { ticket: true })`, `createTicketMenu(dialog)`, `<mk-menu ticket>` o `<Menu.Root ticket>` aplican la presentación de Siena. El motor conserva foco, teclado, Escape y selección. Apertura recortada .9 s; contenido desde 150%, 1.1 s con stagger .02. El kit adapta los paneles globales con grid rows a un diálogo local. La receta `ticket-menu` tiene su propia página en el playground.

