# time-field

Hora por segmentos: hora, minutos (y segundos) en el orden del idioma, con a. m./p. m. donde el idioma escribe 12 horas (`es`: 24 h; `en-US`: 12 h). El valor siempre es texto de 24 h («13:05»).

Cada segmento es un `role="spinbutton"`. Las flechas cambian el valor con vuelta y los dígitos ruedan en la dirección del cambio; al teclear se rellena el segmento y se pasa al siguiente; una píldora se desliza tras el segmento con foco (curva swing). En el móvil se abre el teclado numérico (`inputmode="numeric"`), pero el componente escribe siempre el texto: no se cuela nada raro. `min` y `max` marcan el grupo como no válido (una sacudida al pasar a no válido), aunque el valor se sigue informando, como en un input nativo.

## HTML / Astro

```html
<mk-time-field class="mk-time-field" value="09:30" minute-step="15" min="09:00" max="20:00" name="hora"></mk-time-field>
<mk-time-field class="mk-time-field" locale="en-US" seconds></mk-time-field>
```

## React

```tsx
const [time, setTime] = useState<string | null>('09:30');
<TimeField value={time} onChange={setTime} minuteStep={15} />
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `value` | `value` | vacío | `'HH:MM'` o `'HH:MM:SS'` (24 h). |
| `locale` | `locale` | `lang` de la página, o `es` | Orden de los segmentos y formato de 12/24 h. |
| `hourCycle` | `hour-cycle` | el del idioma | `12` o `24`. |
| `seconds` | `seconds` | `false` | Añade los segundos. |
| `minuteStep` | `minute-step` | `1` | Paso de las flechas en minutos (y segundos). |
| `min`, `max` | `min`, `max` | — | `'HH:MM'`; fuera de rango marca `aria-invalid`. |
| `label` | `label` | `'Hora'` | Nombre accesible del grupo. |
| `name` | `name` | — | Input oculto con el texto de 24 h. |
| `disabled`, `readOnly` | `disabled`, `read-only` | `false` | Estados. |
| `onChange(value)` | — | — | Cada cambio; `null` mientras falte algún segmento. |

## Teclado

| Tecla | Acción |
|---|---|
| ↑ / ↓ | Cambia el segmento (con vuelta: 23 → 00) |
| RePág / AvPág | Saltos grandes (3 horas, 15 minutos) |
| Inicio / Fin | Mínimo / máximo del segmento |
| ← / → | Segmento anterior / siguiente |
| Dígitos | Rellenan el segmento y pasan al siguiente |
| Retroceso / Supr | Vacía el segmento; si ya está vacío, vuelve al anterior |
| «a» / «p» | a. m. / p. m. |

## API y eventos

`setValue(value | null, animate = true)`, `focus()`, `value`, `destroy()`. Evento `mk:change` con `{ value }`.

## Estilos

Campo de 12 px sobre `--mk-surface-3`, cifras tabulares, píldora de foco de 6 px en `--mk-accent-soft`; los segmentos vacíos se ven atenuados; no válido dibuja un anillo de `--mk-error`. Con movimiento reducido no hay rodillo ni píldora: el segmento con foco toma el color directamente.
