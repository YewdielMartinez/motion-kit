# json-viewer

Visualizador de JSON con nodos expandibles, montado sobre `tree-view`. Muestra cada clave con su valor coloreado por tipo: textos en verde, números en azul, booleanos en violeta y `null` atenuado en cursiva; los colores (`"#7c5cff"`, `"rgb(…)"`) llevan su muestra. Los objetos y las listas se resumen («6 claves», «3 elementos») y se abren por niveles con el movimiento del árbol: la altura crece (.32 s, curva signature), los hijos salen de un blur y la flecha gira.

Cada fila tiene un botón de copiar que se vuelve una palomita con un pop; Ctrl/⌘ + C copia el valor de la fila enfocada. La búsqueda resalta claves y valores y abre lo que los contiene. Con `setData()` se conserva lo abierto: los valores que cambiaron destellan un momento en el acento y las claves nuevas entran saliendo de un blur, ideal para respuestas que llegan en vivo. La ruta de la fila seleccionada (`$.user.roles[0]`) aparece abajo, lista para copiar.

## HTML / Astro

```html
<mk-json-viewer class="mk-json-viewer" expand-depth="2" search
  data='{"user":{"name":"Ana","roles":["admin","editor"],"color":"#7c5cff"},"total":1250.5}'></mk-json-viewer>

<!-- O el JSON escrito dentro: -->
<mk-json-viewer class="mk-json-viewer" root-name="respuesta">
  <script type="application/json">{ "ok": true, "items": [1, 2, 3] }</script>
</mk-json-viewer>

<script>
  const viewer = document.querySelector('mk-json-viewer');
  viewer.addEventListener('mk:copy', (event) => console.log('Copiado', event.detail.path));
</script>
```

## React

```tsx
<JsonViewer data={respuesta} expandDepth={2} search onSelect={(path, value) => console.log(path, value)} />
```

Cambiar `data` conserva lo abierto y marca lo que cambió.

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `data` | `data` (JSON) | el JSON escrito dentro | El valor a mostrar. |
| `expandDepth` | `expand-depth` | `1` | Niveles abiertos al empezar: `1` muestra las claves de arriba cerradas, `2` las abre… (`Infinity`, todo). |
| `rootName` | `root-name` | — | Una fila para el valor completo con este nombre; sin ella, las claves de arriba son las primeras filas. |
| `search` | `search` | `false` | Campo de búsqueda; un texto es su marcador. |
| `toolbar` | `toolbar` | `true` | Botones para expandir, contraer y copiar todo. |
| `sortKeys` | `sort-keys` | `false` | Claves en orden alfabético. |
| `label` | `label` | `'Datos JSON'` | Nombre accesible. |
| `onSelect(path, value)` | — | — | Se seleccionó una fila. |
| `onCopy(text, path)` | — | — | Se copió un valor. |

## API y eventos

`setData(data)`, `expandAll()`, `collapseAll()`, `reveal(path)`, `filter(texto)`, `copy(path = '$')` (promesa: `true` si se copió), `data`, `destroy()`. Eventos `mk:select` con `{ path, value }` y `mk:copy` con `{ text, path }`. El ayudante `jsonPath(padre, clave)` arma rutas como las del visor.

## Variables CSS

`--mk-jv-height` (alto máximo antes de desplazarse dentro), `--mk-jv-string`, `--mk-jv-number`, `--mk-jv-boolean` (colores de los valores; cambian solos en modo oscuro).

## Accesibilidad

Es un árbol de WAI-ARIA con todo su teclado (↑ ↓, → abre, ← cierra, `*`, Inicio, Fin, escribir para saltar), con Ctrl/⌘ + C para copiar sin buscar el botón. Los botones de copiar no son paradas de tabulación y dicen qué copian («Copiar $.user.name»). Un estado discreto anuncia cada copia, las coincidencias y lo que cambió con datos nuevos. Con movimiento reducido no hay destellos ni animaciones.
