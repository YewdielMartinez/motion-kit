# filter-builder

Constructor de filtros combinados: condiciones (campo · operador · valor) en grupos que se cumplen con **Y** (todas) u **O** (alguna), anidables hasta `maxDepth` niveles.
- **Combinador:** el interruptor Y/O es un control segmentado con un indicador que se desliza (.45 s), y los conectores entre condiciones ruedan a la letra nueva.
- **Añadir y quitar:** una condición o un grupo nuevo entra con blur, con su campo enfocado; uno que se quita se pliega.
- **Valor según el tipo:** el control sigue el tipo del campo (texto, número, fecha, lista, sí/no) y el operador decide cuántos valores pide («entre» pide dos). Un número que no lo es se sacude.

Cada cambio entrega una copia del filtro (`onChange`) y la frase que lo lee («Mostrar donde Estado es Activo y (Monto mayor que 100 o VIP es sí).»).

La lógica pura está en `core/filter.ts` y se exporta: `matchesFilter(registro, filtro, campos)` aplica el filtro a tus datos (texto sin mayúsculas ni tildes, fechas por día, condiciones incompletas no filtran) y `describeFilter(filtro, campos)` lo escribe en español.

## HTML / Astro

```html
<mk-filter-builder class="mk-filter-builder" fields='[
  {"key":"estado","label":"Estado","type":"select","options":[{"value":"activo","label":"Activo"},{"value":"pausado","label":"Pausado"}]},
  {"key":"monto","label":"Monto","type":"number"},
  {"key":"alta","label":"Fecha de alta","type":"date"},
  {"key":"cliente","label":"Cliente"}]'></mk-filter-builder>
```

## React

```tsx
const [filter, setFilter] = useState<FilterGroup>();
<FilterBuilder fields={FIELDS} value={filter} onChange={setFilter} />
const visible = rows.filter((row) => !filter || matchesFilter(row, filter, FIELDS));
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `fields` | `fields` (JSON) | — | `{ key, label, type?, options? }[]`; `type`: `text`, `number`, `date`, `select`, `boolean`. |
| `value` | `value` (JSON) | grupo vacío | `{ id, combinator: 'and' \| 'or', rules: [...] }`. |
| `maxDepth` | `max-depth` | `2` | Niveles de grupos (2: grupos dentro del principal). |
| `label` | `label` | `'Filtros'` | Nombre accesible. |
| `summary` | `summary` | `true` | La frase bajo el constructor. |
| `onChange(filter)` | — | — | Cada cambio (una copia). |

## Operadores

Texto: contiene, no contiene, es, no es, empieza por, termina en, está vacío, no está vacío. Número: igual a, distinto de, mayor que, mayor o igual que, menor que, menor o igual que, entre, vacío. Fecha: es el, antes del, después del, entre, vacío. Lista: es, no es, vacío. Sí/no: es sí, es no.

## API y eventos

`setValue(filter)`, `clear()`, `value`, `summary`, `destroy()`. Evento `mk:change` con `{ value, summary }`. Con movimiento reducido todo cambia sin animación.
