# calendar

El calendario de Melon Mind. Tiene vista de mes y de semana, día de hoy marcado y eventos como chips con estado (pendiente, completado o cancelado), hora y color propio.

- **Al cargar:** los días entran desde arriba con blur (y −20 px, blur 16 → 0, 0.5 s), 5 ms uno tras otro, y después los eventos, 20 ms uno tras otro. Es el `flowChilds` del `CalendarComponent` original.
- **Cambiar de mes o semana:** la rejilla vieja sale 30 px hacia un lado (0.12 s) y, cuando ya casi no se ve, la nueva entra 30 px desde el otro (0.25 s `ease-out`), como los horarios de su selector de citas. Van en secuencia, sin fundido cruzado, para que no se mezclen dos meses llenos de eventos. Luego vuelven a entrar los eventos.
- **Hover:** el fondo del día cambia en 0.3 s y el número tiene resorte de radio y escala (`cubic-bezier(.38,.49,0,2)`).

Origen: REA de la app de Melon Mind (`REA - Melonmind/informe-app.md`, `calendar.css`, `CalendarComponent.js`).

## HTML / Astro

```html
<mk-calendar class="mk-calendar" locale="es" first-day="0"
  events='[{"id":1,"title":"Ana","start":"2026-10-23T10:00","status":"pending"}]'>
  <div class="mk-calendar__header">
    <h3 class="mk-calendar__title" data-mk-calendar-title>Calendario</h3>
    <div class="mk-calendar__views" role="group" aria-label="Vista">
      <button type="button" data-mk-calendar-view="month">Mes</button>
      <button type="button" data-mk-calendar-view="week">Semana</button>
    </div>
    <button type="button" class="mk-calendar__nav" data-mk-calendar-prev aria-label="Anterior">←</button>
    <button type="button" class="mk-calendar__nav" data-mk-calendar-today>Hoy</button>
    <button type="button" class="mk-calendar__nav" data-mk-calendar-next aria-label="Siguiente">→</button>
  </div>
  <div data-mk-calendar-grid></div>
</mk-calendar>
<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-calendar']);
</script>
```

Sólo `[data-mk-calendar-grid]` es obligatorio. Las demás piezas del header son opcionales. Si cambias el atributo `events`, los eventos se actualizan sin perder el mes ni el foco. Sin custom element: `createCalendar(root, opciones)`.

## React

```tsx
<Calendar
  events={citas}
  onSelect={(day) => abrirDia(day)}
  onEventClick={(event) => abrirCita(event.id)}
/>
```

`events` y `selected` se actualizan en el sitio. `date` y `view` son iniciales: el usuario navega libremente.

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `date` | `date` | hoy | Mes o semana inicial (`Date` o `"2026-10-23"`) |
| `view` | `view` | `'month'` | `'month'` o `'week'` |
| `firstDay` | `first-day` | `0` | Primer día de la semana (0 = domingo) |
| `locale` | `locale` | `'es'` | Nombres de mes y día, formato de hora |
| `events` | `events` (JSON) | `[]` | `{ id, title, start, end?, allDay?, status?, color? }` |
| `maxEvents` | `max-events` | `3` | Chips por día en la vista de mes antes de «+N más» |
| `selected` | `selected` | — | Día seleccionado |
| `today` | `today` | — | Fija «hoy» (demos, pruebas) |
| `labels` | — | español | `more(n)`, `events(n)`, `status` |
| `onSelect(date)`, `onEventClick(event)`, `onNavigate({start, end, view})` | — | — | Callbacks |

API: `next()`, `prev()`, `goToday()`, `setDate(d)`, `setView(v)`, `setEvents(list)`, `select(d | null, notify)`, `date`, `view`, `selected`, `range`, `destroy()`. Eventos DOM: `mk:select` `{date, key}`, `mk:event` `{event}` y `mk:navigate` `{start, end, view}`.

Un evento con `end` en otro día aparece en cada día que cubre, hasta dos meses.

## Variables CSS

`--mk-calendar-gap`, `--mk-calendar-radius`, `--mk-calendar-day-height` y `--mk-calendar-event-color` (por evento, con `color`).

## Accesibilidad

Rejilla ARIA (`grid` / `row` / `columnheader` / `gridcell`) con un solo botón de día en el orden de tabulación:

| Tecla | Acción |
|---|---|
| Flechas | Día anterior/siguiente, misma semana anterior/siguiente |
| Inicio / Fin | Principio/fin de semana |
| RePág / AvPág | Mes anterior/siguiente (con Mayúsculas, año) |
| Enter / Espacio | Seleccionar el día |

Cada día anuncia la fecha completa y cuántos eventos tiene. Hoy lleva `aria-current="date"`. Los chips son botones con título, hora y estado. En móvil (< 680 px) los chips del mes se reducen a puntos de color. Con movimiento reducido no hay entradas, deslizamiento ni transiciones.
