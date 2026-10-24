# slot-picker

El selector de citas de Melon Mind («Agendar cita»): a la izquierda un mes compacto y a la derecha los horarios del día elegido. Sirve para reservas, citas o mesas.

- **Cambiar de día:** los horarios salen 30 px hacia un lado y entran 30 px desde el otro (0.25 s `ease-out`), en la dirección del cambio. El original usa una View Transition `time-slot`.
- **Primera lista:** entra creciendo (escala .7, blur 32 → 0, 0.3 s `cubic-bezier(.38,.49,0,1.1)`), 20 ms entre horarios.
- **Encabezado del día:** se abre de 0 a 56 px en 0.5 s `cubic-bezier(.38,.49,0,1.4)`.
- **Horario elegido:** se ilumina en 0.7 s (escala .8 → 1, blur 16 → 0).
- **Cambiar de mes:** los días se deslizan igual que los horarios.

Origen: REA de la app de Melon Mind (`appt-creator.css`, `schedulePicker.css`, `CreateApptManager.js`).

## HTML / Astro

```html
<mk-slot-picker class="mk-slot-picker" locale="es" min="2026-10-23" closed-days="[0]"
  slots='["09:00","10:00","11:30","16:00","17:30"]'>
  <div class="mk-slot-picker__calendar">
    <div class="mk-slot-picker__month">
      <h3 class="mk-slot-picker__title" data-mk-slot-title></h3>
      <button type="button" class="mk-slot-picker__nav" data-mk-slot-prev aria-label="Mes anterior">←</button>
      <button type="button" class="mk-slot-picker__nav" data-mk-slot-next aria-label="Mes siguiente">→</button>
    </div>
    <div data-mk-slot-days></div>
  </div>
  <div class="mk-slot-picker__panel">
    <p class="mk-slot-picker__heading" data-mk-slot-heading></p>
    <div data-mk-slot-times></div>
    <input type="hidden" name="cita" data-mk-slot-value>
  </div>
</mk-slot-picker>
```

El input oculto `[data-mk-slot-value]` lleva `YYYY-MM-DDTHH:mm` y emite `input`/`change`, así que funciona dentro de un `<form>`. Si cambias el atributo `slots`, la lista se actualiza sin perder el día. Sin custom element: `createSlotPicker(root, opciones)`.

## React

```tsx
<SlotPicker
  name="cita"
  min={new Date()}
  closedDays={[0]}
  slots={(day) => fetch(`/api/horarios?dia=${dayKey(day)}`).then((r) => r.json())}
  onChange={({ value }) => setCita(value)}
  actions={<button className="mk-button">Agendar</button>}
/>
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `slots` | `slots` (JSON) | `[]` | Lista igual todos los días, mapa `{"2026-10-23": [...]}` o función `(día) => lista \| Promise<lista>`. Horas `HH:mm` |
| `date` | `date` | hoy | Mes inicial (y día elegido si no hay `value`) |
| `value` | `value` | — | `"2026-10-23T10:30"` o `{ date, time }` |
| `min`, `max` | `min`, `max` | — | Días fuera de rango deshabilitados; flechas de mes limitadas |
| `closedDays` | `closed-days` (JSON) | `[]` | Días de la semana cerrados (0 = domingo) |
| `isDisabled(date)` | — | — | Regla propia |
| `firstDay` | `first-day` | `0` | Primer día de la semana |
| `locale` | `locale` | `'es'` | Nombres de mes y día |
| `labels` | — | español | `placeholder`, `empty`, `loading`, `heading(date)` |
| `onChange({date, time, key, value})`, `onDateChange(date)` | — | — | Callbacks |

API: `selectDate(d)`, `selectTime(t | null)`, `setSlots(fuente)`, `date`, `time`, `value`, `destroy()`. `mk:change` lleva `{date, time, key, value}`. Si los horarios llegan por promesa, mientras cargan se muestra `loading` con `aria-busy`, y una respuesta vieja nunca pisa a la más reciente.

## Accesibilidad

Los días forman una rejilla ARIA con foco móvil: flechas, Inicio/Fin y RePág/AvPág para cambiar de mes. Los horarios son un `radiogroup`: las flechas mueven la selección, y el grupo está etiquetado por el encabezado del día. Los días deshabilitados son botones `disabled`. Con movimiento reducido no hay deslizamiento, entradas ni resaltado animado.
