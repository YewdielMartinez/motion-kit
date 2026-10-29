# range-calendar

Calendario para elegir un rango de fechas en dos clics, de uno o dos meses. El primer clic (o Enter) fija el inicio, que rebota; mientras eliges el final, al señalar se ve una banda más clara con borde discontinuo; el segundo clic cierra el rango (en cualquier dirección) y su banda se dibuja desde el inicio hasta el final (curva wipe, 12 ms entre días, 0,35 s como mucho); el día final rebota. Los días que no se pueden elegir (`min`, `max`, `unavailable`) aparecen tachados y un rango no puede cruzarlos: si lo intentas, el día pulsado pasa a ser el nuevo inicio. Al cambiar de mes, la cuadrícula se desliza como en `calendar`.

## HTML / Astro

```html
<mk-range-calendar class="mk-range-calendar" visible-months="2" min="2026-11-10"
  unavailable="2026-12-24,2026-12-25"></mk-range-calendar>
<mk-range-calendar class="mk-range-calendar" start="2026-11-23" end="2026-11-26"></mk-range-calendar>
```

## React

```tsx
const [range, setRange] = useState<{ start: Date; end: Date } | null>(null);
<RangeCalendar value={range} onChange={setRange} visibleMonths={2} unavailable={(day) => day.getDay() === 0} />
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `value` | `start`, `end` | — | Rango `{start, end}` (Date o `'AAAA-MM-DD'`). |
| `month` | `month` | inicio del rango, o hoy | Primer mes visible. |
| `visibleMonths` | `visible-months` | `1` | `1` o `2` meses. |
| `firstDay` | `first-day` | `1` (lunes) | Primer día de la semana (0 = domingo). |
| `min`, `max` | `min`, `max` | — | Límites. |
| `unavailable` | `unavailable` (lista con comas) | — | Días `'AAAA-MM-DD'` o una función `(día) => boolean`. |
| `locale` | `locale` | `lang` de la página, o `es` | Nombres de meses y días. |
| `today` | `today` | hoy | Para demos y pruebas. |
| `labels` | — | Mes anterior / Mes siguiente | Nombres de los botones. |
| `selection` | — | `'range'` | `'single'`: un clic elige un solo día (lo usa `date-time-picker`). |
| `onChange(range)` | — | — | Rango cerrado `{start, end}` (Date). |

## Teclado

| Tecla | Acción |
|---|---|
| ← / → | Día anterior / siguiente |
| ↑ / ↓ | Semana anterior / siguiente |
| Inicio / Fin | Principio / final de la semana |
| RePág / AvPág | Mes anterior / siguiente (con Mayús: año) |
| Enter / Espacio | El primer día fija el inicio; el segundo cierra el rango |

Solo un día es tabulable (tabindex itinerante); al salir de los meses visibles con el teclado, el calendario cambia de mes.

## API y eventos

`setValue(range | null, animate = true)`, `next()`, `prev()`, `focusDay(día, animate = true)` (con `animate=false` cambia de mes sin deslizar), `value`, `month`, `destroy()`. `bandDuration(días)` dice cuántos segundos tarda en asentarse un rango (banda y rebote del día final). Evento `mk:change` con `{ start: 'AAAA-MM-DD', end: 'AAAA-MM-DD', length }` (días incluidos).

## Estado de los días

Atributos en cada botón de día: `data-mk-today`, `data-mk-anchor`, `data-mk-in-range`, `data-mk-range-start`, `data-mk-range-end`, `data-mk-preview` (y `-start`/`-end`), `aria-disabled="true"`. La celda (`role="gridcell"`) lleva `aria-selected="true"` en los días del rango.

## Variables CSS

`--mk-range-day` (2.5rem; 2.25rem bajo 380 px), `--mk-range-band` (`--mk-accent-soft`). Esquinas exteriores de 20 px, botones de 8 px. Con movimiento reducido no hay deslizamiento, banda animada ni rebotes.
