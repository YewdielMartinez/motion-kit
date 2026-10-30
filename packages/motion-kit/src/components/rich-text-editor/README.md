# rich-text-editor

Editor de texto enriquecido: un área de escritura con una barra para negrita, cursiva, subrayado, tachado, títulos, listas, citas, código y enlaces. Los botones rebotan al pulsarlos, y los formatos que tiene el texto bajo el cursor se iluminan mientras te mueves (su píldora crece desde dentro). Atajos: Ctrl/⌘ + B, I, U y K, Ctrl/⌘ + Mayús + X para tachar, y Ctrl/⌘ + Z e Y para deshacer y rehacer.

Admite Markdown mientras escribes: «# » y «## » crean títulos, «- » o «* » una lista, «1. » una lista numerada, «> » una cita, y **negrita** o `código` se convierten en línea con un breve destello. Lo que pegas conserva solo el formato seguro (sin estilos, clases ni scripts). El editor de enlaces crece desde su botón. El contador pasa a rojo y el área se sacude una vez al superar `maxLength`. Un campo oculto lleva el HTML para los formularios, y el texto de ayuda se desvanece al escribir.

## HTML / Astro

```html
<form>
  <mk-rich-text-editor class="mk-rich-text-editor" name="descripcion" max-length="500" placeholder="Cuenta tu idea…">
    <p>Contenido <strong>inicial</strong>.</p>
  </mk-rich-text-editor>
</form>

<script>
  const editor = document.querySelector('mk-rich-text-editor');
  editor.addEventListener('mk:change', (event) => console.log(event.detail.html, event.detail.text));
</script>
```

## React

```tsx
const [html, setHtml] = useState('<p>Hola</p>');

<RichTextEditor value={html} onChange={(next) => setHtml(next)} maxLength={500} toolbar={['bold', 'italic', '|', 'ul', 'ol', '|', 'link']} />;
```

`value` es el contenido inicial; después, un valor distinto que llegue de la app lo reemplaza (el eco de `onChange` no).

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `value` | `value` | el HTML escrito dentro | Contenido inicial (se limpia igual que lo pegado). |
| `placeholder` | `placeholder` | `'Escribe algo…'` | Texto de ayuda con el área vacía. |
| `toolbar` | `toolbar` (lista) | todos | Botones en orden; `'|'` separa grupos: `bold`, `italic`, `underline`, `strike`, `h2`, `h3`, `ul`, `ol`, `quote`, `code`, `link`, `clear`, `undo`, `redo`. |
| `maxLength` | `max-length` | — | Caracteres antes de que el contador se ponga rojo (se puede seguir escribiendo). |
| `counter` | `counter` | `'words'` (`'characters'` con `maxLength`) | `'words'`, `'characters'` o `false`. |
| `name` | `name` | — | Campo oculto con el HTML para formularios. |
| `label` | `label` | `'Editor de texto'` | Nombre accesible del área. |
| `readOnly` | `read-only` | `false` | Solo lectura, sin barra. |
| `markdown` | `markdown` | `true` | Atajos de Markdown al escribir. |
| `onChange(html, texto)` | — | — | Cada cambio. |

## API y eventos

`setValue(html)`, `focus()`, `exec(comando, valor?)` (por ejemplo, `exec('link', 'https://…')`), `value` (HTML limpio), `text`, `element`, `destroy()`. Evento `mk:change` con `{ html, text }`. El limpiador (`sanitizeHtml`) también se exporta.

## Variables CSS

`--mk-rte-max-height` (alto máximo del área antes de desplazarse, `28rem`).

## Accesibilidad

El área es un `textbox` multilínea con nombre; la barra es un `toolbar` de WAI-ARIA (← → Inicio Fin entre botones, una sola parada de tabulación) con botones etiquetados (incluyen su atajo) y `aria-pressed` para los formatos. Pasar el límite marca `aria-invalid` y se anuncia; el editor de enlaces se cierra con Escape y devuelve el foco y la selección al texto. Con movimiento reducido los cambios son inmediatos.
