# ai-mascot

Una mascota de asistente: un mochi blando con dos orejitas y cara, que cambia de ánimo (reposo, escucha, piensa, escribe, habla, feliz, error, duerme) y, al escribir, se funde en tres puntos que rebotan.

Origen: un solo personaje vectorial (SVG) movido por un motor de muelles. Cada estado es una pose objetivo y cada número de la pose es un muelle, así que un cambio en cualquier momento parte de donde está el personaje (nada espera a que termine nada). El salto es balístico (aplasta al caer), las orejas van con retraso, y la respiración, los parpadeos, las miradas y el nivel de voz se suman en cada frame. `typing` funde el propio cuerpo en tres puntos con el goo del kit (`components/blob-nav/goo.ts`): se calienta al cruzar y se enfría al separarse, así que en reposo nada va filtrado. Pulsación con `press`, entrada `pop` con `blurIn`, temblor de error con `shake` (curva `EASE.shake`).

## HTML / Astro

```html
<mk-ai-mascot class="mk-ai-mascot" state="idle" size="96" interactive></mk-ai-mascot>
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

<AiMascot state={busy ? 'thinking' : 'idle'} size={48} interactive onPoke={saludar} instanceRef={mascot} />;
// Audio en vivo: mascot.current?.setLevel(nivel) desde tu bucle.
```

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `state` | `state` | `'idle'` | `idle` respira y parpadea; `listening` se inclina, levanta las orejas y abre los ojos; `thinking` mira arriba y a los lados con un brillo que gira dentro; `typing` se funde en tres puntos; `speaking` se aplasta y estira con la voz y abre la boca; `happy` salta y sonríe; `error` tiembla con cara de preocupación; `sleeping` cierra los ojos y respira más lento. |
| `level` | `level` | `0` | Nivel de voz 0…1. Mueve `listening` y `speaking`. Sin nivel, `speaking` charla solo. |
| `size` | `size` | `96` (CSS) | Ancho y alto en px. Nítido desde 32 (avatar de chat) hasta 200 o más; el goo y el tamaño óptico de la cara se ajustan solos. |
| `colors` | `colors` (JSON) | `--mk-chart-1`, `-7`, `-5` | Hasta tres colores CSS para el cuerpo; si das menos, se repiten. |
| `interactive` | `interactive` | `false` | Lo convierte en botón: se hunde al pulsar, salta, sonríe y dispara `onPoke`. |
| `follow` | `follow` | `true` | Los ojos siguen al puntero en `idle` y `listening`. Nunca con el dedo. |
| `blink` | `blink` | `true` | Parpadeos naturales a intervalos aleatorios (a veces dobles). |
| `labels` | `labels` (JSON) | en español | Nombre accesible de cada estado (`{ thinking: 'Pensando…' }`). |
| `onPoke` | evento `mk:poke` | — | Al pulsarlo, tocarlo, activarlo con Intro o Espacio, o al llamar a `poke()`. |
| `onStateChange` | evento `mk:state` | — | `(state, previous)`; el evento lleva `{ state, previous }`. |

Instancia: `setState(state)`, `state`, `setLevel(n)`, `level`, `poke()`, `set(opciones)`, `destroy()`.

## Variables CSS

`--mk-ai-mascot-size`, `--mk-ai-mascot-c1`, `--mk-ai-mascot-c2`, `--mk-ai-mascot-c3` (cuerpo), `--mk-ai-mascot-depth` (lado en sombra), `--mk-ai-mascot-ink` (ojos y boca), `--mk-ai-mascot-cheek`, `--mk-ai-mascot-alert` (tinte de error).

Los colores por defecto son los de los gráficos del kit, no los del tema: en OLED el acento es blanco y una paleta solo del tema se queda gris.

## Accesibilidad

Sin `interactive` es `role="img"` y su `aria-label` dice el estado («Asistente pensando»). Con `interactive` es `role="button"` con `tabindex="0"`: Intro y Espacio lo activan (la tecla mantenida no repite) y el foco dibuja el anillo del acento. El dibujo es `aria-hidden`.

Coste: una suscripción al ticker compartido del kit por instancia, que duerme fuera de pantalla (IntersectionObserver) y con la pestaña oculta. No lee el layout en cada frame: la posición se guarda y se renueva al hacer scroll, al redimensionar o cada dos segundos mientras mira al puntero.

Con movimiento reducido no hay bucle, deriva ni respiración: cada estado se muestra al instante y sigue siendo claramente expresivo; `setLevel` responde igual, `typing` son tres puntos quietos y la pulsación sigue disparando `onPoke`. `destroy()` quita el dibujo, el filtro, los eventos, el puntero y los timers, y deja la raíz como estaba.
