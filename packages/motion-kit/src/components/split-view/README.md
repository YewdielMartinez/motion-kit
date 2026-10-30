# split-view

Vista dividida en dos áreas con tamaño configurable, lado a lado o una sobre otra. Por dentro usa el divisor de `resizable-panel`: se arrastra (cede como goma en los límites y regresa con un resorte), responde al teclado, cierra un lado de golpe si lo arrastras muy por debajo de su mínimo, y con doble clic vuelve a la proporción inicial. Sus botones cierran cualquiera de los dos lados y lo vuelven a abrir (.3 s, curva swing).

`setRatio()` se desliza hasta la proporción pedida (.45 s, curva signature). Con `stackBelow`, cuando la vista es más angosta que esos píxeles, las áreas se apilan y el divisor gira con ellas. La proporción se puede recordar (`storageKey`).

## HTML / Astro

```html
<mk-split-view class="mk-split-view" ratio="0.35" stack-below="640" labels="Bandeja,Mensaje" style="height: 28rem">
  <section>…lista…</section>
  <section>…mensaje…</section>
</mk-split-view>
```

## React

```tsx
const split = useRef<SplitViewHandle>(null);

<SplitView ref={split} ratio={0.35} stackBelow={640} labels={['Bandeja', 'Mensaje']} onChange={guardar}>
  {[<Bandeja key="bandeja" />, <Mensaje key="mensaje" />]}
</SplitView>;

split.current?.toggle('start');
```

Una `ratio` nueva se desliza hasta ahí.

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `orientation` | `orientation` | `'horizontal'` | `'horizontal'`: lado a lado; `'vertical'`: una sobre otra. |
| `ratio` | `ratio` | `0.5` | Parte de la primera área (0–1). |
| `min` | `min` | `15` | Tamaño mínimo de cada área, en %. |
| `collapsible` | `collapsible` | `true` | Qué lados se pueden cerrar: `true` (ambos), `'start'`, `'end'` o `false`. |
| `stackBelow` | `stack-below` | `0` | Apilar las áreas por debajo de este ancho en px. |
| `storageKey` | `storage-key` | — | Recordar la proporción en `localStorage`. |
| `labels` | `labels` | `'Primera área', 'Segunda área'` | Nombres de las áreas (o su `data-label`). |
| `onChange(ratio)` | — | — | Al terminar un cambio. |
| `onCollapse(side)` | — | — | `'start'`, `'end'` o `null` al abrirse. |

## API

`setRatio(ratio, animate = true)`, `collapse('start' | 'end')`, `expand()`, `toggle(side)`, `ratio`, `collapsed`, `orientation`, `destroy()`.

## Accesibilidad

El divisor es un `separator` de WAI-ARIA con su valor, su texto y una etiqueta con los nombres de las áreas; ← → (o ↑ ↓) lo mueven, Inicio y Fin lo llevan a los límites e Intro cierra o abre la primera área. Un área cerrada queda oculta también para los lectores de pantalla. Con movimiento reducido los cambios son inmediatos.
