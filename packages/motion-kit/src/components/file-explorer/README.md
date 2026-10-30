# file-explorer

Explorador de carpetas y archivos: el árbol de carpetas a un lado, la ruta como *breadcrumb* y el contenido de la carpeta como lista (nombre, tamaño y fecha, ordenable) o como cuadrícula de iconos grandes. Los iconos son dibujos: las carpetas, en el color de acento; los archivos, una hoja teñida según su familia (imagen, PDF, documento, hoja de cálculo, presentación, código, comprimido, audio o video) con la extensión en una etiqueta.

Al abrir una carpeta, el contenido se empuja: el anterior sale hacia un lado con blur y el nuevo entra por el otro (.34 s, curva signature); al volver, al revés. El árbol y la ruta lo siguen. Al cambiar entre lista y cuadrícula, cada icono vuela a su nuevo lugar (Flip, .5 s). Ordenar desliza los elementos a su nuevo orden (el resorte de layout del kit). Una carpeta nueva crece desde un blur y pide su nombre ahí mismo; un nombre repetido sacude el campo. Lo eliminado se encoge y lo demás cierra el hueco.

Para mover, arrastra: se levanta una tarjeta con el número de elementos que sigue al puntero y se inclina con su velocidad. Una carpeta bajo ella (en el contenido, en el árbol o en la ruta) abre la tapa, y las ramas del árbol se abren tras un momento. Al soltar, la tarjeta vuela hacia la carpeta. En pantallas táctiles, el arrastre empieza con una pulsación larga.

## HTML / Astro

```html
<mk-file-explorer class="mk-file-explorer" root-label="Mi unidad"
  files='[{"id":"docs","name":"Documentos","children":[
            {"id":"cv","name":"Currículum.pdf","size":184320,"modified":"2026-10-02"},
            {"id":"facturas","name":"Facturas","children":[]}]},
          {"id":"notas","name":"notas.txt","size":900}]'></mk-file-explorer>

<script>
  const explorer = document.querySelector('mk-file-explorer');
  explorer.addEventListener('mk:open', (event) => abrir(event.detail.entry));
  explorer.addEventListener('mk:change', (event) => guardar(event.detail.files, event.detail.change));
</script>
```

## React

```tsx
const [files, setFiles] = useState(inicial);

<FileExplorer files={files} onChange={setFiles} onOpen={(file) => preview(file)} rootLabel="Mi unidad" />;
```

Lo que devuelve `onChange` puede volver como `files` sin redibujar nada; unos `files` distintos que lleguen de la app reemplazan lo que se muestra.

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `files` | `files` (JSON) | `[]` | Lo que contiene la carpeta superior: `{ id, name, kind?, children?, size?, modified? }[]`. Una entrada con `children` (o `kind: 'folder'`) es una carpeta. |
| `rootLabel` | `root-label` | `'Inicio'` | Nombre de la carpeta superior. |
| `folder` | `folder` | `'/'` | Carpeta abierta al empezar. |
| `view` | `view` | `'list'` | `'list'` o `'grid'`. |
| `tree` | `tree` | `true` | El árbol de carpetas (se oculta por debajo de 560 px). |
| `readOnly` | `read-only` | `false` | Sin crear, renombrar, eliminar ni mover. |
| `locale` | `locale` | el `lang` más cercano | Idioma de fechas, tamaños y orden. |
| `label` | `label` | `'Explorador de archivos'` | Nombre accesible. |
| `onOpen(file)` | — | — | Se abrió un archivo (doble clic o Intro). |
| `onNavigate(folder)` | — | — | Se abrió una carpeta. |
| `onSelectionChange(ids)` | — | — | Cambió la selección. |
| `onViewChange(view)` | — | — | Cambió la vista (también desde su interruptor). |
| `onChange(files, change)` | — | — | Tras crear, renombrar, eliminar o mover; `change` dice qué pasó (`{ type: 'create' \| 'rename' \| 'delete' \| 'move', … }`). |

## API y eventos

`open(id)` (una carpeta, o un archivo: abre su carpeta y llama a `onOpen`), `up()`, `setView(view)`, `select(ids)`, `createFolder(nombre?)`, `rename(id, nombre?)` (sin nombre, lo pide en su sitio), `remove(ids?)`, `move(ids, carpeta)`, `setFiles(files)`, `files`, `folder`, `selection`, `view`, `destroy()`. Eventos `mk:open` con `{ id, entry }`, `mk:navigate` con `{ id, folder }`, `mk:select` con `{ ids }` y `mk:change` con `{ files, change }`.

## Teclado

Flechas para moverse (en la cuadrícula, también ← →), Mayús para extender la selección, Ctrl/⌘ para mover el foco sin seleccionar y Ctrl/⌘ + Espacio para sumar, Ctrl/⌘ + A selecciona todo, Intro abre, Retroceso o Alt + ↑ suben, F2 renombra, Supr elimina, Ctrl/⌘ + X y Ctrl/⌘ + V mueven a otra carpeta, Escape limpia la selección y escribir salta a un nombre. Durante un arrastre, Escape lo cancela.

## Variables CSS

`--mk-fx-height` (alto, `26rem`), `--mk-fx-side` (ancho del árbol, `13rem`).

## Accesibilidad

Una región con nombre; el contenido es un `listbox` de selección múltiple con un solo elemento tabulable, y cada opción dice su nombre, su tipo, su tamaño y su fecha. El árbol sigue el patrón de árbol de WAI-ARIA y la ruta es un `nav`. Un estado discreto anuncia cada carpeta abierta, cada cambio y cada movimiento; el error de un nombre se lee desde el campo. Mover también se puede hacer sin arrastrar (Ctrl + X, Ctrl + V). Con movimiento reducido no hay deslizamientos, vuelos ni inclinación.
