# tooltip

Descripción breve junto a su disparador. Aparece cuando el puntero se detiene sobre él (400 ms), en cuanto el foco del teclado llega (al momento) o con una pulsación larga en pantallas táctiles (500 ms). Toma el lado preferido, cambia al opuesto si no cabe, se mantiene dentro de la ventana y apunta con una flecha al centro del disparador. Vive en la capa superior (API `popover`), así que ningún `overflow` lo recorta.

Movimiento (línea Melon Mind): sale de la flecha con un pop (escala .85, 4 px hacia el disparador, blur 4 → 0, .22 s) y se va en .12 s. Si pasas a otro tooltip en menos de .4 s, aparece al instante con un fundido simple («caliente»). El texto nuevo cambia con un fundido.

## HTML / Astro

```html
<mk-tooltip class="mk-tooltip" content="Copiar enlace">
  <button class="mk-button mk-button--icon" aria-label="Copiar">⧉</button>
</mk-tooltip>

<!-- Sin content usa el title del disparador (y lo quita, para que no salga el del navegador). -->
<mk-tooltip placement="right"><button title="Ajustes">⚙</button></mk-tooltip>
```

## React

```tsx
<Tooltip content={copied ? 'Copiado' : 'Copiar enlace'}>
  <button onClick={copy}>⧉</button>
</Tooltip>
```

El primer elemento enfocable dentro es el disparador (o `[data-mk-tooltip-trigger]`). Si no hay ninguno, el propio contenedor recibe `tabindex="0"`.

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `content` | `content` | el `title` del disparador | Texto del tooltip. |
| `placement` | `placement` | `'top'` | `top`, `bottom`, `left`, `right` o `auto` (el lado con más espacio). |
| `openDelay` | `open-delay` | `400` | Espera al señalar, en ms. |
| `closeDelay` | `close-delay` | `100` | Espera al salir, en ms. |
| `interactive` | `interactive` | `false` | El puntero puede entrar en el tooltip (enlaces, texto seleccionable). |
| `arrow` | `arrow` | `true` | Flecha hacia el disparador. |
| `onOpenChange(open)` | — | — | Al abrirse o cerrarse. |

## API y eventos

`open()`, `close()`, `setContent(texto)` (un texto vacío lo oculta), `isOpen`, `destroy()`. Evento `mk:open-change` con `{ open }`.

## Accesibilidad

`role="tooltip"` y `aria-describedby` en el disparador. Escape lo oculta sin mover el foco (WCAG 1.4.13). Con movimiento reducido aparece y desaparece sin animación. Variable CSS: `--mk-tooltip-bg` (cristal invertido).
