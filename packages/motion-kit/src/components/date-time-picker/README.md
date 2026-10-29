# date-time-picker

Fecha y hora en un solo control: un campo por segmentos en el orden y con la unión del idioma («23/11/2026, 13:05» en español; 12 h con AM/PM donde el idioma lo usa). El botón del calendario hace crecer un panel desde sí mismo (un diálogo anclado, como `menu`), y su contenido entra en cascada como las opciones de un menú:
- un calendario de un solo día (`range-calendar` con `selection: 'single'`);
- un campo de hora (`time-field`);
- los botones «Ahora» y «Listo».

Elegir un día conserva la hora; cambiar la hora conserva el día; cada cambio hace rodar los dígitos del campo. Al escribir una fecha y hora completas se comprueban `min`, `max` y los días no disponibles: fuera de rango marca el campo, dice por qué debajo y lo sacude una vez al salir. `onChange` informa de los valores válidos (y de `null` si se vacía el campo).

Importa también `css/components/dialog.css`, `range-calendar.css` y `time-field.css` (o el CSS completo). La CLI los copia: la entrada `requires` dialog, range-calendar y time-field.

## HTML / Astro

```html
<mk-date-time-picker class="mk-date-time-picker" value="2026-11-23T10:30" minute-step="15"
  min="2026-11-10T08:00" name="cita"></mk-date-time-picker>
```

## React

```tsx
<DateTimePicker value={when} onChange={setWhen} minuteStep={15} unavailable={(day) => day.getDay() === 0} />
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `value` | `value` | — | Date o `'AAAA-MM-DDTHH:MM'` (hora local). |
| `min`, `max` | `min`, `max` | — | Límites (con hora). |
| `locale` | `locale` | `lang` de la página, o `es` | Orden de los segmentos y nombres. |
| `hourCycle` | `hour-cycle` | el del idioma | `12` o `24`. |
| `minuteStep` | `minute-step` | `5` | Paso de los minutos con las flechas. |
| `firstDay` | `first-day` | `1` (lunes) | Primer día de la semana. |
| `unavailable` | `unavailable` (lista) | — | Días `'AAAA-MM-DD'` o una función. |
| `today` | `today` | hoy | Para demos y pruebas. |
| `label` | `label` | `'Fecha y hora'` | Nombre accesible del campo. |
| `name` | `name` | — | Campo oculto con `'AAAA-MM-DDTHH:MM'`. |
| `disabled` | `disabled` | `false` | Desactivado. |
| `onChange(value)` | — | — | Date válido o `null`. |

## API y eventos

`open()`, `close()`, `setValue(valor | null)`, `value`, `isOpen`, `destroy()`. Evento `mk:change` con `{ value: 'AAAA-MM-DDTHH:MM' | null }`. Utilidades `toDateTimeValue(input)` y `dateTimeKey(date)`.

## Teclado

En el campo, el de `time-field`: las flechas cambian el segmento, los dígitos lo rellenan y pasan al siguiente, Retroceso borra y vuelve. En el panel, el de `range-calendar` y `time-field`; Escape o «Listo» lo cierran y el foco vuelve al botón. Con movimiento reducido el panel aparece sin crecer y no hay rodillo, sacudida ni píldora.
