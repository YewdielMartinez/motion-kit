# signature-pad

Área de firma con tinta SVG suavizada, captura de puntero para ratón, lápiz y tacto, historial de trazos y exportación. Las coordenadas normalizadas conservan la firma cuando cambia el tamaño. No necesita un contexto canvas para dibujar ni exportar SVG.

```ts
import { createSignaturePad } from '@yewdiel21/motion-kit';
import '@yewdiel21/motion-kit/css/components/signature-pad';

const pad = createSignaturePad(document.querySelector('.mk-signature-pad'), {
  label: 'Firma de entrega',
  name: 'signature',
  onChange(data, detail) {
    console.log(data.strokes.length, detail.reason);
  },
});

const saved = pad.exportData();
pad.clear();
pad.undo();
pad.importData(saved); // false si los datos no son válidos; no cambia la firma
const svg = pad.exportSVG({ width: 800, height: 300 });
const png = await pad.exportPNG({ background: '#ffffff', scale: 2 }); // Blob | null
pad.destroy();
```

El contenedor vanilla es `<div class="mk-signature-pad"></div>`. Se añaden el área, las herramientas y el estado; `destroy()` elimina esos nodos, observadores, animaciones, capturas y eventos, y restaura los atributos originales. Los nodos originales del contenedor conservan su identidad. `createSignaturePad(null)` devuelve una instancia inerte.

## React

```tsx
import { useRef, useState } from 'react';
import { SignaturePad } from '@yewdiel21/motion-kit/react';
import type { SignatureData, SignaturePadInstance } from '@yewdiel21/motion-kit';

function Form() {
  const [value, setValue] = useState<SignatureData>({ version: 1, strokes: [] });
  const pad = useRef<SignaturePadInstance | null>(null);
  return <SignaturePad value={value} onChange={setValue} instanceRef={pad} name="signature" />;
}
```

`value` controla los datos; acepta las ediciones desde `onChange` para conservarlas. Si el propietario mantiene el mismo valor, la firma vuelve a ese valor al renderizar. Un valor aceptado conserva el historial. `defaultValue` inicia una firma no controlada. Las actualizaciones externas no notifican `onChange`; reemplazar datos diferentes reinicia el historial. `instanceRef` expone la API y vuelve a `null` al desmontar. `disabled` y `readOnly` cambian sin perder datos ni historial. Cambiar otras opciones reconstruye el área conservando los datos, pero reinicia el historial.

## Custom element / Astro

```html
<mk-signature-pad
  class="mk-signature-pad"
  label="Firma de entrega"
  name="signature"
  width="2.4"
></mk-signature-pad>
```

Registra `defineSignaturePad()` desde `@yewdiel21/motion-kit/elements`, o usa el registro general de elementos. `MkSignaturePadElement` expone `data`, `isEmpty`, `canUndo`, `canRedo`, `undo()`, `redo()`, `clear()`, `importData()`, `exportData()`, `exportSVG()` y `exportPNG()`. Los métodos operan mientras el elemento está conectado. El atributo `data` admite el JSON versionado; un cambio inválido conserva la firma anterior. Las opciones booleanas admiten presencia o `="false"`; la opción `readOnly` corresponde a `read-only`. Las ediciones sobreviven a desconexión y reconexión, aunque el historial se reinicia. Cambiar `disabled` o `read-only` conserva el historial; otras opciones lo reinician.

## Opciones y API

| Opción | Valor inicial | Uso |
| --- | --- | --- |
| `data` | `{ version: 1, strokes: [] }` | Datos iniciales del motor. |
| `label` | `Área de firma` | Nombre accesible del dibujo. |
| `hint` | Instrucciones en español | Descripción visible y accesible. |
| `placeholder` | `Firma aquí` | Texto decorativo cuando está vacío. |
| `color` | Color de texto del tema | Color literal CSS de los trazos nuevos. |
| `width` | `2.4` | Ancho de tinta en píxeles CSS, limitado a 0.1–64. |
| `toolbar` | `true` | Botones nativos Deshacer, Rehacer y Limpiar. |
| `disabled` / `readOnly` | `false` | Bloquean dibujo y herramientas de edición. |
| `name` | Sin input | Input oculto con el JSON completo. Se excluye del formulario si está deshabilitado. |
| `historyLimit` | `50` | Entre 1 y 100 pasos de deshacer. |
| `onChange(data, detail)` | — | Una notificación por trazo completo o cambio de API. |

`data` y `exportData()` devuelven copias profundas. `importData(unknown, notify = true)` valida todo antes de reemplazar; devuelve `false` si falla, sin alterar datos, historial ni el trazo activo. Una importación diferente reinicia deshacer/rehacer. Importar los mismos datos conserva el historial y no notifica. `undo()`, `redo()` y `clear()` son operaciones reversibles; dibujar después de deshacer elimina la rama de rehacer. Un trazo cancelado, la pérdida de captura, el desenfoque o la desactivación descartan el trazo incompleto. Las exportaciones incluyen solo trazos terminados.

`setDisabled(boolean)` y `setReadOnly(boolean)` actualizan el modo del motor. Las llamadas de API pueden modificar datos incluso en modo deshabilitado o de solo lectura; esos modos bloquean la interacción del usuario. Las llamadas que cambian datos no hacen nada después de `destroy()`.

El evento burbujeante `mk:change` contiene `SignaturePadChangeDetail` en `event.detail`: `{ data, reason, isEmpty, canUndo, canRedo }`. `reason` es `draw`, `undo`, `redo`, `clear`, `import` o `reset`. El reset nativo de un formulario restaura los datos iniciales y limpia el historial; respeta un evento cancelado. Los datos entregados al callback y al evento son copias independientes de la firma interna. No se notifica al montar ni durante el movimiento del puntero.

## Datos y exportaciones

```ts
interface SignaturePoint { x: number; y: number } // ambos 0–1
interface SignatureStroke { points: SignaturePoint[]; color: string; width: number }
interface SignatureData { version: 1; strokes: SignatureStroke[] }
```

Se aceptan como máximo 500 trazos y 50 000 puntos en total. Se rechazan versiones desconocidas, números no finitos, coordenadas fuera de 0–1, trazos sin puntos, anchos fuera de 0.1–64 y colores inválidos. Los colores admiten valores literales hexadecimales, `rgb()` / `hsl()` y nombres CSS; no admiten variables, `currentColor`, URLs ni servidores de pintura. La presión del lápiz no cambia el ancho: todos los trazos tienen un ancho constante y terminaciones redondeadas.

`exportSVG({ width?, height?, background? })` devuelve un SVG independiente sin guías, texto de ayuda ni controles. El tamaño predeterminado es el área actual, o 640 × 240 antes del primer layout. Los tamaños explícitos se limitan a 1–4096 px. El fondo es transparente salvo que pases un color. Las posiciones se escalan al tamaño solicitado; el ancho de tinta sigue expresado en píxeles. Cambiar la proporción del área estira la geometría de la firma proporcionalmente a cada eje.

`exportPNG({ width?, height?, background?, scale? })` rasteriza el mismo SVG mediante canvas e imagen del navegador. `scale` vale 2 por defecto y se limita a 1–4. Devuelve `Promise<Blob | null>`: `null` si no hay canvas 2D, la imagen no carga, el navegador impide la rasterización, pasan 10 segundos o se destruye la instancia. La política CSP de la página debe permitir imágenes `data:` para esta función. SVG y JSON siguen disponibles sin canvas. PNG no tiene dependencias ni peticiones de red.

## Tema, interacción y accesibilidad

La tarjeta usa `--mk-surface-*`, `--mk-outline-soft`, `--mk-text`, `--mk-muted`, `--mk-font` y `--mk-accent`. Personaliza `--mk-signature-height`, `--mk-signature-paper` y `--mk-signature-ink`; esta última debe contener un color literal y afecta los trazos nuevos. El color ya capturado se conserva con los datos.

Los controles nativos están etiquetados, usan foco visible y se recorren con Tab; Enter o Espacio activan sus acciones. El SVG tiene nombre y descripción, y un estado `aria-live="polite"` anuncia el número de trazos. Dibujar a mano requiere puntero y no tiene equivalente completo de teclado; cuando tu flujo necesite otra forma de firmar, proporciona una entrada de nombre o una alternativa adecuada junto al componente. Solo el área de dibujo bloquea los gestos táctiles; las herramientas permiten desplazarse normalmente. El modo de solo lectura y el deshabilitado permiten los gestos de desplazamiento sobre el área. GSAP da un pequeño rebote a las herramientas; con movimiento reducido se omite. La tinta sigue el puntero inmediatamente en ambos modos.
