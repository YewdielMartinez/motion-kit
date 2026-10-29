# empty-state

Estado vacío: ilustración, título, una línea de ayuda y acciones, para un sitio que aún no tiene nada (sin resultados, bandeja vacía, error, tarea terminada). Las ilustraciones son SVG en línea con los colores del tema.

Cuando entra en pantalla, la ilustración aparece con un pop (escala .85, blur 12 → 0, .6 s) y el texto y las acciones entran después (12 px y blur 8, 60 ms entre piezas). Luego queda un movimiento suave en reposo: el sobre flota, la lupa da vueltas, la hoja asoma de la carpeta, el aviso respira y los destellos parpadean. Se pausa cuando sale de pantalla. `update()` cambia el contenido con un fundido con blur.

## HTML / Astro

```html
<mk-empty-state class="mk-empty-state" illustration="search" title="Sin resultados"
  description="Prueba con otras palabras o quita algún filtro."
  actions='[{"id":"clear","label":"Quitar filtros"},{"id":"new","label":"Crear tarea"}]'></mk-empty-state>
```

Sin `title` ni `description`, conserva el contenido que escribas dentro y solo añade la ilustración delante.

## React

```tsx
<EmptyState illustration="inbox" title="Bandeja vacía" description="Aquí verás los mensajes nuevos."
  actions={[{ id: 'compose', label: 'Escribir mensaje' }]} onAction={(id) => id === 'compose' && openComposer()} />
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `illustration` | `illustration` | `'inbox'` | `inbox`, `search`, `folder`, `error`, `success` o `none`. |
| `title` | `title` | — | Título (h3). |
| `description` | `description` | — | Texto de ayuda. |
| `actions` | `actions` (JSON) | — | `{ id, label, variant?, href? }[]`; la primera es primaria y las demás tonales. |
| `loop` | `loop` | `true` | Movimiento suave en reposo. |
| `onAction(id, event)` | — | — | Al pulsar una acción. |

## API y eventos

`update({ illustration, title, description, actions })`, `destroy()`. Evento `mk:action` con `{ id }`.

## Estilo

Columna centrada de 28rem como máximo. Variables para recolorear la ilustración: `--mk-empty-ink`, `--mk-empty-fill`, `--mk-empty-card`, `--mk-empty-accent`, `--mk-empty-soft`, `--mk-empty-alert`. Con movimiento reducido no hay entrada ni movimiento en reposo.
