# activity-feed

Registro de acciones de usuarios en el sistema: lo más reciente arriba, agrupado por día («Hoy», «Ayer», «Lunes, 16 de noviembre»). Cada entrada tiene un avatar (foto, o iniciales sobre un color que sale del nombre, así cada persona conserva el suyo) con una insignia del tipo de acción, la frase «**Ana Gómez** comentó en <u>Tarea 12</u>», una hora relativa que se actualiza cada minuto y, si hace falta, una cita.

La actividad nueva (`prepend()`) entra arriba: las entradas de abajo se deslizan (el resorte de layout del kit, .62 s) mientras las nuevas caen saliendo de un blur y conservan un resaltado suave que se apaga. Si quien lee bajó por la lista, en lugar de moverle el contenido aparece una píldora «↑ 3 novedades» (el número rueda con cada llegada); al pulsarla sube y las mete. «Cargar más» al final pide entradas antiguas a `onLoadMore()` y las deja entrar en cascada; cuando ya no hay, lo dice.

## HTML / Astro

```html
<mk-activity-feed class="mk-activity-feed" style="--mk-af-height: 28rem"
  items='[{"id":"1","actor":"Ana Gómez","action":"comentó en","target":"Tarea 12","href":"/tareas/12","time":"2026-11-23T09:12","kind":"comment","detail":"¿Lo vemos mañana?"},
          {"id":"2","actor":{"name":"Luis Peña","avatar":"/luis.jpg"},"action":"cerró","target":"Tarea 9","time":"2026-11-22T18:40","kind":"complete"}]'></mk-activity-feed>

<script>
  const feed = document.querySelector('mk-activity-feed');
  // Llega algo en vivo (un socket, un intervalo…):
  feed.prependItems([{ id: '3', actor: 'Sofía Ruiz', action: 'subió', target: 'propuesta.pdf', time: new Date(), kind: 'upload' }]);
  // Entradas antiguas cuando quieras:
  feed.appendItems(older);
</script>
```

## React

```tsx
const feed = useRef<ActivityFeedHandle>(null);

<ActivityFeed ref={feed} items={recent} onLoadMore={() => api.olderThan(cursor)} style={{ maxHeight: 448 }} />;

// después
feed.current?.prepend([nueva]);
```

En React `items` es reactivo: cuando la lista cambia, el feed anima solo lo nuevo (por `id`) sin recrear el motor. Lo añadido antes de las entradas actuales entra arriba (tras la píldora si quien lee bajó), lo añadido después entra al final, y cualquier otro cambio (editar, quitar, reordenar) se repinta en su sitio. Una lista nueva con el mismo contenido no hace nada.

```tsx
const [items, setItems] = useState(inicial);
useEffect(() => socket.on('actividad', (nueva) => setItems((lista) => [nueva, ...lista])), []);
<ActivityFeed items={items} />
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `items` | `items` (JSON) | `[]` | `{ id, actor, action, target?, href?, time, detail?, kind? }[]`; `actor` es un nombre o `{ name, avatar? }`. |
| `onLoadMore()` | — | — | Muestra «Cargar más»; resuelve con las entradas anteriores o con `[]` cuando no hay más. |
| `locale` | `locale` | el `lang` más cercano | Idioma de las fechas. |
| `label` | `label` | `'Actividad'` | Nombre accesible. |
| `emptyLabel` | `empty-label` | `'Sin actividad todavía'` | Texto sin entradas. |
| `scroller` | `scroller` (`auto`, `window` o un selector) | el propio feed | Qué desplaza quien lee. En una app suele desplazarse la página o un panel: pasa ese elemento, `window` o `'auto'` (el ancestro más cercano que se desplaza; si no hay, la ventana). Decide si lo nuevo espera tras la píldora (la parte de arriba del feed quedó fuera de vista) y hasta dónde sube al pulsarla. Con un scroller externo el feed crece con su contenido y la píldora se pega arriba de ese scroller. |
| `labels` | `labels` (JSON) | español | Textos para otro idioma (ver abajo). |

### Textos (`labels`)

Plantillas con `{count}`; lo que no pases conserva el texto en español.

| Clave | Por defecto |
|---|---|
| `loadMore` | `'Cargar más'` |
| `loading` | `'Cargando…'` |
| `retry` | `'Reintentar'` |
| `end` | `'No hay más actividad'` |
| `loaded` | `'{count} más'` (anunciado al cargar) |
| `newItem` / `newItems` | `'{count} novedad'` / `'{count} novedades'` (píldora y anuncio) |
| `noDate` | `'Sin fecha'` |
| `empty` | `'Sin actividad todavía'` (`emptyLabel` tiene prioridad) |

Los días («Hoy», «Ayer») y las horas relativas siguen `locale`.

```tsx
<ActivityFeed ref={feed} items={recent} scroller="auto" locale="en"
  labels={{ loadMore: 'Load more', loading: 'Loading…', retry: 'Try again', end: 'No more activity', newItem: '{count} new update', newItems: '{count} new updates' }} />
```

`kind` (la insignia): `comment`, `create`, `update`, `delete`, `upload`, `complete` o `mention`.

## API

`prepend(items)` (en el elemento, `prependItems`), `append(items)` (`appendItems`), `setItems(items)`, `items`, `destroy()`.

## Variables CSS

`--mk-af-height` (alto máximo antes de desplazarse dentro; también vale `max-height` en el elemento), `--mk-af-avatar-l` y `--mk-af-avatar-ink-l` (luminosidad del fondo y de las iniciales del avatar).

## Accesibilidad

Un `role="feed"` con cada entrada como `article`; las horas son `<time datetime>` con la fecha completa en su título. Un estado discreto anuncia lo nuevo («Sofía Ruiz subió propuesta.pdf», «3 novedades») y lo que se cargó. Al pulsar la píldora el foco pasa a la primera entrada nueva. Con movimiento reducido todo cambia sin animación.
