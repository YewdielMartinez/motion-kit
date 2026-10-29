# stat-card

Tarjeta de KPI con su tendencia. Cuando entra en pantalla, la cifra cuenta hasta su valor (.9 s) con el formato del idioma de la página (moneda, porcentaje, compacto). La variación respecto a `previous` va en una insignia (▲ o ▼ y el porcentaje): verde cuando va en la buena dirección (`positive` dice cuál), roja cuando no, neutra si no cambia. Aparece con un pop mientras la flecha da un empujón. Una minigráfica de `series` se dibuja sola (.9 s) con un área suave y un punto final que rebota; `target` llena una barra de meta.

`update()` cuenta desde la cifra mostrada hasta la nueva, hace rodar los dígitos de la insignia, gira la flecha si cambia la tendencia y transforma la minigráfica hacia los puntos nuevos.

## HTML / Astro

```html
<mk-stat-card class="mk-stat-card" label="Ingresos" value="128400" previous="118900"
  format='{"style":"currency","currency":"MXN","maximumFractionDigits":0}'
  series="90,98,104,101,118,128" target="150000"></mk-stat-card>
```

## React

```tsx
<StatCard label="Cancelaciones" value={42} previous={51} positive="down" comparison="vs. mes pasado" series={trend} />
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `label` | `label` | — | Nombre del indicador. |
| `value` | `value` | — | Cifra actual. |
| `previous` | `previous` | — | Cifra con la que se compara. |
| `format` | `format` (JSON) | 1 decimal | Opciones de `Intl.NumberFormat` o una función. |
| `locale` | `locale` | `lang` de la página | Idioma de los números. |
| `positive` | `positive` | `'up'` | Qué dirección es buena (`down` para costos, bajas, latencia). |
| `comparison` | `comparison` | `'vs. periodo anterior'` | Con qué se compara. |
| `series` | `series` (lista con comas) | — | Valores de la minigráfica (dos o más). |
| `target` | `target` | — | Meta: una barra muestra el avance. |
| `countOnView` | `count-on-view` | `true` | Contar al entrar en pantalla; `false` la muestra al momento. |

## API

`update({ value, previous, series, target, … })`, `destroy()`.

## Accesibilidad y estilo

La cifra visible es `aria-hidden`; una frase con los valores finales habla por ella («Ingresos: $128,400. Sube 8,0 % vs. periodo anterior.»). Tarjeta de 20 px sobre `--mk-surface-1`. Variables: `--mk-stat-good`, `--mk-stat-bad`, `--mk-stat-line`. Con movimiento reducido todo aparece en su valor final.
