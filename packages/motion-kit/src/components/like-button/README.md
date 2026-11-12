# like-button

Botón de «me gusta» con corazón y contador (`aria-pressed`). Al darle: el corazón se encoge, se rellena desde el centro y rebota a 1.25 con curva elástica, salen un anillo y siete pares de partículas y el contador rueda hacia arriba. Al quitarlo, el relleno se vacía y el contador rueda hacia abajo.

```html
<mk-like-button class="mk-like-button" count="128"></mk-like-button>
```

`defineElements()`, `createLikeButton(root, options)` (root es el botón o lo contiene) o `<LikeButton count={128} onChange={(liked, count) => save(liked)} />` (con `liked` es controlado; `defaultLiked` si no).

Opciones: `liked=false`, `count=0`, `label='Me gusta'` (nombre accesible; el número visible se suma al nombre), `hideCount`, `onChange(liked, count)`. API: `setLiked(liked, notify=true)`, `setCount(n)`, `setLabel(label)`, `setHideCount(hide)`, `liked`, `count`, `destroy()`. Evento `mk:change` con `{liked, count}`. En React y en el elemento, cambiar `label` o `hideCount` actualiza el botón en su sitio (no se recrea, así una animación de «me gusta» en curso continúa). Cifras grandes en notación compacta.

Variables: `--mk-like-color` (#f43f5e), `--mk-like-color-2` (partículas). El estado en reposo del corazón vive en el CSS (`aria-pressed`), así que crear botones no lee estilos; las animaciones toman el relleno mientras corren y lo devuelven al terminar. Movimiento reducido: el estado cambia sin rebote ni partículas.
