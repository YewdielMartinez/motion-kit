# code-block

Bloque de código con título y lenguaje opcionales, números de línea y botón copiar con confirmación. El código siempre se trata como texto: una cadena que parece HTML se muestra como código, nunca se interpreta. Las líneas largas se desplazan con la barra de [`scroll-area`](../scroll-area/README.md), clara sobre el editor; al arrastrarla toma el color de las palabras clave.

```html
<mk-code-block class="mk-code-block" title="Instalar" language="bash">
  <pre><code>npm install @yewdiel21/motion-kit gsap</code></pre>
</mk-code-block>
```

`defineElements()`, `createCodeBlock(root, options)` o `<CodeBlock code={source} language="ts" title="main.ts" lineNumbers />`.

Opciones: `code` (sin ella se usa y se copia el texto actual de `<code>`), `language`, `title`, `lineNumbers`, `highlight` (colorea la sintaxis; por defecto cuando el lenguaje está soportado), `highlightLines` (líneas a marcar, desde 1), `copyLabel='Copiar'`, `copiedLabel='Copiado'`, `errorLabel='No se pudo copiar'`, `onCopy(ok)`. API: `setCode(text)`, `copy(): Promise<boolean>`, `code`, `destroy()`. Evento `mk:copy` con `{ok, code}`.

Copiar usa la Clipboard API con el texto exacto (espacios, tabs y saltos de línea). El resultado se anuncia en un estado educado y se refleja en el botón (`data-mk-copied` / `data-mk-copy-error` durante 2 s). Si el portapapeles no está disponible o lo deniega, el código queda seleccionado para copiarlo a mano. Una copia que termina después de `destroy()` no toca el DOM.

El marcado propio se respeta: `pre > code`, `[data-mk-code-copy]`, `[data-mk-code-status]`, `[data-mk-code-header]`; las piezas que faltan se crean y `destroy()` las quita y restaura texto y atributos. El clic de copiar es delegado, así que un framework puede volver a renderizar el botón. Los números de línea son un contador CSS que no se selecciona ni se copia. El resaltado es propio y sin dependencias: ts/js/tsx/jsx, json, css, html/xml/svg/astro/vue y shell; cada token es un `span` creado con `textContent`, así que el código nunca se interpreta como HTML. Siempre es un editor oscuro (también en tema claro): barra con tres puntos, título, lenguaje y botón copiar; radio de 12px para que las líneas largas no choquen con una esquina curva (se desplazan en horizontal).

Variables: `--mk-code-radius` (12px), `--mk-code-bg`, `--mk-code-bar`, `--mk-code-text` y los colores de sintaxis `--mk-code-keyword`, `--mk-code-string`, `--mk-code-number`, `--mk-code-comment`, `--mk-code-function`, `--mk-code-tag`, `--mk-code-attr`, `--mk-code-property`; el botón muestra la etiqueta de éxito o error mediante `data-mk-feedback`. Movimiento reducido quita la escala al pulsar.
