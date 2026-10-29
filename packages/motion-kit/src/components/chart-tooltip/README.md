# chart-tooltip

Tooltip avanzado para gráficas. Sobre la `chart` de motion-kit (creada con `tooltip: false`) sigue la selección de la propia gráfica, que le pasa el punto, cada serie y su valor anterior por `mk:select`, y deja la guía y los marcadores a la gráfica. Sobre cualquier otra gráfica sigue al puntero por `labels` (de borde a borde en líneas, en el centro de cada hueco en barras, dentro de `inset`) y dibuja una guía punteada y, con `min`/`max`, un marcador por serie. El teclado también la mueve (flechas, Inicio, Fin, Escape).

La tarjeta es el cristal invertido de Melon Mind: la etiqueta y una fila por serie con su valor, la variación respecto al punto anterior (▲ ▼ %) y, si lo pides, su parte del total, más una fila de total. Aparece con un pop (.25 s), se desliza entre puntos hacia el lado con espacio y los valores que cambian ruedan en su dirección. Un clic la fija: se queda aunque el puntero salga (el pin aparece con un giro); otro clic o Escape la suelta.

## HTML / Astro

```html
<mk-chart-tooltip class="mk-chart-tooltip" share>
  <mk-chart class="mk-chart" type="line" tooltip="false" labels="Ene,Feb,Mar"
    series='[{"name":"Ingresos","values":[120,150,140]},{"name":"Gastos","values":[80,95,70]}]'></mk-chart>
</mk-chart-tooltip>

<!-- Sobre otra gráfica (SVG o canvas propios): -->
<mk-chart-tooltip labels="L,M,X,J,V" series='[{"name":"Visitas","values":[4,6,5,8,7]}]'
  inset='{"left":40,"right":16,"top":12,"bottom":28}' min="0" max="10">
  <canvas id="grafica"></canvas>
</mk-chart-tooltip>
```

## React

```tsx
<ChartTooltip share total>
  <Chart type="bar" labels={weeks} series={teams} tooltip={false} />
</ChartTooltip>
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `labels`, `series` | `labels`, `series` (JSON) | — | Datos, en modo independiente (`{ name, values, color? }`). |
| `align` | `align` | `'edge'` | `edge` (líneas) o `center` (barras). |
| `inset` | `inset` (JSON) | 0 | Margen del área de la gráfica dentro del contenedor, en px. |
| `min`, `max` | `min`, `max` | — | Escala vertical: con ella se dibujan marcadores. |
| `formatValue(n)` | — | 2 decimales | Formato de los valores. |
| `delta` | `delta` | `true` | Variación respecto al punto anterior. |
| `share` | `share` | `false` | Parte del total de cada fila. |
| `total` | `total` | con 2+ series | Fila de total. |
| `sort` | `sort` | `false` | Filas de mayor a menor. |
| `pin` | `pin` | `true` | Un clic fija la tarjeta. |
| `label` | `label` | `'Gráfica'` | Nombre accesible en modo independiente. |
| `onIndexChange(index)` | — | — | Al cambiar de punto. |

## API y eventos

`show(i)`, `hide()`, `update(options)`, `index`, `pinned`, `destroy()`. Evento `mk:index-change` con `{ index, pinned }`.

## Accesibilidad

Sobre `chart`, la tabla y los anuncios son los de la gráfica. En modo independiente el contenedor es enfocable y un estado discreto anuncia cada punto al moverse con el teclado. Con movimiento reducido no hay pop ni deslizamientos.
