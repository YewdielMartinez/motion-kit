# ai-mascot

Una mascota de asistente con dos personajes. `jelly` (por defecto) es una gelatina viva: cuerpo translúcido con luz que fluye por dentro, un núcleo que brilla, destellos que flotan, orbitan o saltan, y un temblor real que viaja por el cuerpo cuando se mueve, lo tocas o cambia de ánimo. `blob` es el mochi con dos orejitas de la primera versión, sin cambios. Los dos cambian de estado (reposo, escucha, piensa, escribe, habla, feliz, error, duerme) y, al escribir, se funden en tres bolitas que rebotan.

Origen: un solo personaje vectorial (SVG) movido por un motor de muelles. Cada estado es una pose objetivo y cada número de la pose es un muelle, así que un cambio en cualquier momento parte de donde está el personaje (nada espera a que termine nada).

**Gelatina.** El contorno es un anillo de 32 puntos, cada uno un muelle atado a sus vecinos: un golpe, un salto, un aterrizaje o un cambio de ánimo inyecta velocidad y la onda recorre el cuerpo con rebote; el anillo conserva el volumen (lo que se hunde en un sitio se hincha en otro). Encima, una matriz de squash y stretch con muelles. Dentro (recortado al cuerpo): el degradado gira, tres volúmenes de color derivan, el núcleo late con el estado y la voz, los destellos suben en reposo y orbitan al pensar, anillos de sonido salen al hablar y llegan al escuchar, un brillo desliza al inclinarse y la luz rebota desde la base. La cara vive en su propio plano: se retrasa respecto al cuerpo en los saltos y se mueve más que la luz de detrás, lo que da profundidad. `typing` funde el cuerpo en tres bolitas con el goo del kit (`components/blob-nav/goo.ts`) solo mientras se funde: en reposo nada va filtrado.

## HTML / Astro

```html
<mk-ai-mascot class="mk-ai-mascot" state="idle" size="96" palette="candy" interactive></mk-ai-mascot>
<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-ai-mascot']);

  const mascot = document.querySelector('mk-ai-mascot');
  mascot.state = 'thinking'; // o setAttribute('state', …): no recrea el motor
  mascot.setLevel(0.6); // nivel de voz 0…1, cada frame si quieres
  mascot.addEventListener('mk:poke', () => console.log('¡hola!'));
</script>
```

## React

```tsx
const mascot = useRef<AiMascotInstance | null>(null);

<AiMascot state={busy ? 'thinking' : 'idle'} size={48} palette="ocean" interactive onPoke={saludar} instanceRef={mascot} />;
// Audio en vivo: mascot.current?.setLevel(nivel) desde tu bucle.
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `state` | `state` | `'idle'` | `idle` respira, parpadea y te sigue con la mirada; `listening` se inclina, abre los ojos y recibe ondas de sonido; `thinking` mira arriba, enciende el núcleo y los destellos orbitan; `typing` se funde en tres bolitas; `speaking` pulsa con la voz, abre la boca y lanza ondas; `happy` salta, sonríe y suelta destellos; `error` tiembla, se tiñe y se preocupa; `sleeping` se aplana y respira más lento. |
| `character` | `character` | `'jelly'` | `'jelly'` o `'blob'`. Cambia en vivo: se monta el otro en la misma raíz con el mismo estado y nivel. |
| `palette` | `palette` | `'aurora'` (jelly) | `aurora`, `candy`, `citrus`, `ocean`, `ember` o `theme` (los colores de gráfico del tema). Cada una está afinada para claro y oscuro. En `blob` sin paleta se conservan los colores del tema. `null` vuelve al valor por defecto. |
| `colors` | `colors` (JSON) | la paleta | Hasta tres colores CSS para el cuerpo; si das menos, se repiten. Ganan a `palette`. |
| `level` | `level` | `0` | Nivel de voz 0…1. Mueve `listening` y `speaking`. Sin nivel, `speaking` charla solo. |
| `size` | `size` | `96` (CSS) | Ancho y alto en px. Nítido desde 24 (avatar de chat) hasta 200 o más; el goo y el tamaño óptico de la cara se ajustan solos. |
| `wobble` | `wobble` | `1` | Cuánto tiembla la gelatina, 0…2 (0 = cuerpo quieto). Solo `jelly`. |
| `glow` | `glow` | `1` | Intensidad del halo y de la luz interior, 0…2. Solo `jelly`. |
| `speed` | `speed` | `1` | Ritmo de su vida (respiración, luz que fluye, parpadeos, destellos), 0.25…3. Solo `jelly`. |
| `interactive` | `interactive` | `false` | Lo convierte en botón: se hunde bajo el dedo, tiembla desde donde lo tocas, salta, sonríe y dispara `onPoke`. |
| `follow` | `follow` | `true` | Los ojos siguen al puntero en `idle` y `listening`. Nunca con el dedo. |
| `blink` | `blink` | `true` | Parpadeos naturales a intervalos aleatorios (a veces dobles). |
| `labels` | `labels` (JSON) | en español | Nombre accesible de cada estado (`{ thinking: 'Pensando…' }`). |
| `onPoke` | evento `mk:poke` | — | Al pulsarlo, tocarlo, activarlo con Intro o Espacio, o al llamar a `poke()`. |
| `onStateChange` | evento `mk:state` | — | `(state, previous)`; el evento lleva `{ state, previous }`. |

Instancia: `setState(state)`, `state`, `setLevel(n)`, `level`, `poke()`, `set(opciones)`, `character`, `destroy()`.

## Personalización

Las variables se pueden poner en la propia raíz o en cualquier ancestro, salvo `--mk-ai-mascot-c1…c3` (se escriben en la raíz, o usa `colors`; para un ancestro, `--mk-ai-mascot-color-1…3`).

| Variable | Por defecto | Qué cambia |
|---|---|---|
| `--mk-ai-mascot-size` | `96px` | Ancho y alto; todo el dibujo escala con ella. |
| `--mk-ai-mascot-color-1` … `-3` | la paleta | Colores del cuerpo desde un ancestro (arriba, centro, abajo). |
| `--mk-ai-mascot-c1` … `-c3` | la paleta (`--mk-chart-1`, `-7`, `-5` en `theme` y en `blob`) | Colores del cuerpo en la propia raíz. |
| `--mk-ai-mascot-depth` | mezcla de `c2`/`c3` con violeta oscuro | El lado en sombra del cuerpo. |
| `--mk-ai-mascot-ink` | mezcla de `c2` con tinta oscura | Ojos, boca y cejas. |
| `--mk-ai-mascot-cheek` | mezcla de `c3` con blanco | Rubor de las mejillas. |
| `--mk-ai-mascot-alert` | `--mk-chart-8` | El tinte de `error`. |
| `--mk-ai-mascot-core` | `c1` aclarado | Luz del núcleo interior y de los destellos (jelly). |
| `--mk-ai-mascot-lit` | `c1` aclarado | Luz que rebota desde la base y destellos (jelly). |
| `--mk-ai-mascot-vol1` … `-3` | `c1`/`c3`/`c2` aclarados | Los tres volúmenes de color que derivan dentro (jelly). |
| `--mk-ai-mascot-eyeglow` | `c1` aclarado | El brillo bajo la pupila (jelly). |
| `--mk-ai-mascot-halo` | `46%` | Opacidad máxima del halo (jelly). |
| `--mk-ai-mascot-halo-size` | `18%` | Cuánto sobresale el halo del cuerpo (jelly). |

Las paletas viven en la hoja de estilos como `[data-mk-palette='…']` con `light-dark()`: un tono más luminoso en oscuro y uno más profundo en claro. Los colores por defecto de `blob` y de `theme` son los de los gráficos del kit, no los del tema: en OLED el acento es blanco y una paleta solo del tema se queda gris.

## Accesibilidad

Sin `interactive` es `role="img"` y su `aria-label` dice el estado («Asistente pensando»). Con `interactive` es `role="button"` con `tabindex="0"`: Intro y Espacio lo activan (la tecla mantenida no repite) y el foco dibuja el anillo del acento. El dibujo es `aria-hidden`.

Coste: una suscripción al ticker compartido del kit por instancia, que duerme fuera de pantalla (IntersectionObserver) y con la pestaña oculta. Solo se animan atributos, transformaciones y opacidad: sin filtros por frame (el goo solo mientras se funde) y sin leer el layout en cada frame (la posición se guarda y se renueva al hacer scroll, al redimensionar o cada dos segundos mientras mira al puntero; al pulsar se lee una vez para saber dónde está el dedo).

Con movimiento reducido no hay bucle, deriva ni respiración: cada estado se muestra al instante y sigue siendo claramente distinto (la gelatina feliz muestra tres destellos quietos); `setLevel` responde igual, `typing` son tres bolitas quietas y la pulsación sigue disparando `onPoke`. `destroy()` quita el dibujo, el filtro, los eventos, el puntero y los timers, y deja la raíz como estaba (también los atributos `data-mk-character` y `data-mk-palette`).
