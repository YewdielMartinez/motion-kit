# timeline

Línea de tiempo para historiales de actividades, cambios y eventos: cada evento es un punto sobre un riel, con su hora («hace 2 h», con la fecha completa en el título; se actualiza cada minuto), un título, una descripción y un dato pequeño. El punto lleva un icono o el color de su estado: hecho, en curso (su anillo respira), pendiente (con borde punteado) o con error. El tramo recorrido del riel se rellena con el acento hasta el evento en curso.

Al entrar en pantalla, el riel se dibuja desde el primer punto (.8 s, curva wipe) y los eventos aparecen en cascada saliendo de un blur, 60 ms entre uno y otro. `add()` mete un evento al principio o al final: los demás se deslizan para hacerle sitio (el riel los sigue), el nuevo entra desde un blur, su punto hace pop y un resaltado suave se apaga detrás de él. `update()` lo cambia en su sitio (un estado nuevo vuelve a hacer pop) y `remove()` lo pliega. Con `layout="alternate"`, cuando la línea de tiempo mide 520 px o más, los eventos se reparten a los dos lados del riel; `group` pone cada día como una etiqueta sobre el riel («Hoy», «Ayer», «Lunes, 16 de noviembre»).

## HTML / Astro

```html
<!-- Eventos en JSON… -->
<mk-timeline class="mk-timeline" group
  events='[{"id":"1","title":"Pedido recibido","time":"2026-11-23T09:12","status":"done","icon":"✓"},
           {"id":"2","title":"En camino","time":"2026-11-23T14:30","status":"current","description":"Salió de Monterrey"},
           {"id":"3","title":"Entrega","status":"upcoming","meta":"Estimada: jueves"}]'></mk-timeline>

<!-- …o escritos: el texto del <li> es el título y el <p>, la descripción. -->
<mk-timeline class="mk-timeline">
  <ol>
    <li data-status="done" data-time="2026-11-20">Alta de la cuenta<p>Plan Pro, facturación mensual</p></li>
    <li data-status="current" data-time="2026-11-21T10:00" data-icon="★">Primer proyecto</li>
  </ol>
</mk-timeline>

<script>
  const timeline = document.querySelector('mk-timeline');
  timeline.add({ id: '4', title: 'Entregado', status: 'done', time: new Date() });
</script>
```

## React

```tsx
<Timeline events={history} layout="alternate" group />
```

Cambiar `events` actualiza en su sitio: un evento nuevo en un extremo entra con su animación, uno que cambia de estado vuelve a colorear su punto y uno que desaparece se pliega.

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `events` | `events` (JSON) | los `<li>` escritos | `{ id, title, description?, time?, status?, icon?, meta? }[]`; `status`: `done`, `current`, `upcoming` o `error`. |
| `layout` | `layout` | `'start'` | `'alternate'` reparte los eventos a los dos lados del riel cuando la línea mide 520 px o más. |
| `group` | `group` | `false` | Un encabezado por día. |
| `relative` | `relative` | `true` | Horas relativas («hace 5 min»); `false` muestra fecha y hora. |
| `locale` | `locale` | el `lang` más cercano | Idioma de las fechas. |
| `label` | `label` | `'Historial'` | Nombre accesible de la lista. |

`time` acepta un `Date`, una cadena ISO (`2026-11-23` o `2026-11-23T09:12`) o una marca de tiempo.

## API

`add(event, 'start' | 'end')`, `update(id, cambios)`, `remove(id)`, `setEvents(events)`, `events`, `destroy()`.

## Accesibilidad

Una lista ordenada con nombre propio; cada hora es un `<time datetime>` con la fecha completa en su título, y el estado de cada evento («En curso», «Pendiente», «Con error») se lee después del título. Los encabezados de día son de presentación. Con movimiento reducido no hay animación de entrada y los cambios ocurren sin transición.
