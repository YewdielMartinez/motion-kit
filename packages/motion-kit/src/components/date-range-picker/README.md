# date-range-picker

Selector de rango de fechas: un campo con dos fechas por segmentos (inicio – fin, en el orden del idioma: dd/mm/aaaa en español) y un botón de calendario. El botón abre un `range-calendar` en un diálogo anclado que crece desde él (dos meses desde 680 px de ancho, uno por debajo) y, si das `presets`, unos atajos encima. Como las opciones de `menu`, el contenido (atajos, cabecera y meses) entra en cascada mientras la superficie crece.

Al escribir dos fechas completas se validan: un fin anterior al inicio, una fecha fuera de `min`/`max` o un rango que cruza días no disponibles marcan el campo (`aria-invalid`), lo explican debajo y lo sacuden una vez al salir del campo. Al elegir en el calendario se rellenan las dos fechas (los dígitos ruedan); el panel se queda a la vista mientras la banda se dibuja y el día final rebota, y un momento más (0,35 s), y luego se pliega de vuelta en el botón, que recupera el foco. Si vuelves a tocar el calendario mientras tanto, no se cierra. Un atajo se aplica y cierra al momento, como una opción de menú. Al reabrirlo muestra el mes del rango y descarta un rango a medio elegir. `onChange` solo informa de rangos válidos.

Importa también `css/components/dialog.css` y `css/components/range-calendar.css` (o el CSS completo). La CLI los copia: la entrada `requires` dialog y range-calendar.

## HTML / Astro

```html
<mk-date-range-picker class="mk-date-range-picker" name="viaje" min="2026-11-10"
  presets='[{"label":"Puente de diciembre","start":"2026-12-05","end":"2026-12-08"}]'></mk-date-range-picker>
```

## React

```tsx
const [range, setRange] = useState<{ start: Date; end: Date } | null>(null);
<DateRangePicker value={range} onChange={setRange} unavailable={['2026-12-25']} />
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `value` | `start`, `end` | — | Rango `{start, end}` (Date o `'AAAA-MM-DD'`). |
| `min`, `max` | `min`, `max` | — | Límites. |
| `unavailable` | `unavailable` (lista con comas) | — | Días `'AAAA-MM-DD'` o una función `(día) => boolean`. |
| `firstDay` | `first-day` | `1` (lunes) | Primer día de la semana del calendario. |
| `locale` | `locale` | `lang` de la página, o `es` | Orden de los segmentos y nombres. |
| `today` | `today` | hoy | Para demos y pruebas. |
| `label` | `label` | `'Fechas'` | Nombre accesible del campo. |
| `name` | `name` | — | Inputs ocultos `name[start]` y `name[end]` (`AAAA-MM-DD`). |
| `presets` | `presets` (JSON) | — | `{ label, start, end }[]`: atajos encima del calendario. |
| `disabled` | `disabled` | `false` | Desactiva campo y botón. |
| `onChange(range)` | — | — | Rango válido `{start, end}` (Date). |

## Errores

«La fecha de fin es anterior a la de inicio», «Fecha fuera del rango permitido» y «El rango incluye días no disponibles», en `[data-mk-range-error]` (ligado al campo con `aria-describedby`).

## Teclado

En los campos, el de `time-field`: flechas cambian el segmento, los dígitos lo rellenan y avanzan, Retroceso borra y vuelve, ← / → cambian de segmento. En el calendario, el de `range-calendar`. Escape o un clic fuera cierran el panel y el foco vuelve al botón.

## API y eventos

`open()`, `close()`, `setValue(range | null)`, `value`, `isOpen`, `destroy()`. Evento `mk:change` con `{ start, end, length }`.

Con movimiento reducido el panel aparece sin crecer, se cierra en cuanto eliges y no hay rodillo, sacudida ni píldora.
