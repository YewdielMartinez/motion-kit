# voice-aura

Aura de voz: un campo de color vivo que sube desde el borde inferior de su contenedor, como el de un asistente de voz. Respira en reposo, escucha, piensa y habla, y crece y se acelera con el nivel de la voz (un micrófono, un `<audio>` que suena o niveles que da tu aplicación).

- **Forma:** cinco manchas con degradado radial (sin filtro de desenfoque) y un suelo brillante que la ancla al borde. Derivan solas a su propio ritmo; la parte de arriba se funde con una máscara.
- **Nivel:** `level` (0…1) cambia al instante; el dibujo lo sigue en cada fotograma con ataque rápido y caída más lenta, así nunca tiembla. Sube la altura, aviva el color, hincha las manchas (empezando por el centro) y acelera la deriva.
- **Estados:** `idle` respira despacio (unos 5 s); `listening` junta las manchas en una columna (tu voz); `speaking` las abre a lo ancho con una onda (la del asistente); `thinking` es un brillo lento que las recorre, sin audio. Al cambiar, tamaño, apertura y ritmo se suavizan y los colores se funden en 0,9 s (curva flow): nada salta.
- **Entrada y salida:** `show()` la hace subir desde abajo con desenfoque (curva pop, 0,9 s); `hide()` la hunde (curva blur-away, 0,55 s). Ambas se pueden interrumpir.
- **Colores:** por defecto, los roles del tema (acento, secundario y terciario), así funciona en los 19 temas, claro y oscuro. En OLED es monocroma: luz blanca en oscuro, gris suave en claro.

## HTML / Astro

```html
<div class="chat" style="position: relative">
  <mk-voice-aura class="mk-voice-aura" state="idle" height="48%"></mk-voice-aura>
  …mensajes y composer encima…
</div>

<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-voice-aura']);
  const aura = document.querySelector('mk-voice-aura');
  micButton.addEventListener('click', async () => {
    await aura.connectMicrophone(); // pide permiso; sus pistas se paran con disconnect()
    aura.state = 'listening';
  });
</script>
```

Cada atributo cambia el aura en marcha sin recrearla (el audio conectado sigue). Métodos del elemento: `setLevel(n)`, `connect(stream, { stopTracks })`, `connectMicrophone()`, `connectElement(audio)`, `disconnect()`, `show()`, `hide()`; propiedades `state` y `level`.

## React

```tsx
const aura = useRef<VoiceAuraInstance | null>(null);

<div style={{ position: 'relative' }}>
  <VoiceAura instanceRef={aura} state={speaking ? 'speaking' : listening ? 'listening' : 'idle'} source={micStream} />
  …
</div>

// Niveles propios (por ejemplo, de tu TTS), sin re-render en cada fotograma:
aura.current?.setLevel(nivel);
```

`source` acepta un `MediaStream` o un `HTMLMediaElement`; sus pistas siguen siendo tuyas. Cada prop cambia la instancia en marcha.

## Vanilla

```ts
const aura = createVoiceAura(document.querySelector('.mk-voice-aura'), { state: 'speaking', expressiveness: 0.8 });
aura.setLevel(0.6);
aura.set({ speed: 1.5, colors: ['#3987e5', '#9085e9', '#e87ba4'] });
aura.destroy();
```

**El contenedor debe estar posicionado** (`position: relative` o similar): el aura es `position: absolute` pegada a su borde inferior, con `z-index: 0`. Pon el contenido encima con `position: relative; z-index: 1` (el chat del kit ya lo hace).

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|
| `state` | `state` | `'idle'` | `idle`, `listening`, `speaking` o `thinking`. Otro valor se ignora. |
| `level` | `level` | `0` | Nivel de la voz, 0…1. Mientras hay audio conectado, manda el análisis. |
| `speed` | `speed` | `1` | Multiplica la deriva propia (0…4; 0 = quietas salvo por la voz). |
| `expressiveness` | `expressiveness` | `0.6` | Cuánto deforma el nivel el aura (0…1): con 0 solo cambia la altura; con 1 cada sílaba la estira, la hincha y la ondula. |
| `intensity` | `intensity` | `1` | Opacidad general (0…1). |
| `height` | `height` | `'55%'` | Altura máxima: un número son px; acepta cualquier longitud CSS. `null` vuelve al valor del CSS. |
| `colors` | `colors` (JSON) | tema | Hasta tres colores CSS para todos los estados (`['#f00', '#00f']`) o por estado (`{ speaking: [...] }`). `null` vuelve al tema. |
| `visible` | `visible` | `true` | `false` empieza oculta; al pasar a `true` sube desde abajo. |
| `source` (React) | — | — | `MediaStream` o `HTMLMediaElement` que seguir. |
| `instanceRef` (React) | — | — | La instancia. |

## API

| Método | Qué hace |
|---|---|
| `setState(estado)` / `state` | Cambia de estado con fundido. |
| `setLevel(n)` / `level` | Fija el nivel objetivo (0…1); `level` devuelve el objetivo, no el dibujado. |
| `set(opciones)` | Cambia cualquier opción en marcha. |
| `show()` / `hide()` / `visible` | Sube o hunde el aura. |
| `connect(stream, { stopTracks })` | Sigue el volumen (RMS) de un stream. Crea su propio `AudioContext`, que se cierra al desconectar. No para las pistas salvo `stopTracks: true`. |
| `connectMicrophone(restricciones?)` | Pide el micrófono (`getUserMedia`) y lo sigue; esas pistas son del aura y se paran con `disconnect()` y `destroy()`. Rechaza si no hay permiso. |
| `connectElement(audio)` | Sigue un `<audio>`/`<video>` que suena (por ejemplo, tu TTS) y lo sigue oyéndose. Usa un contexto compartido: la plataforma solo permite una fuente por elemento. |
| `disconnect()` / `connected` | Deja de seguir el audio; el nivel vuelve a 0 con su caída. |
| `destroy()` | Para el bucle, el grafo de audio y las pistas que creó, y quita todo lo que añadió. |

El análisis: `AnalyserNode` (fft 1024), RMS de la señal en el tiempo, en dB (−58 dB → 0, −16 dB → 1), suavizado (ataque .7, caída .16 por fotograma). Todo ocurre en el navegador; nada sale del dispositivo. Sin Web Audio, conectar no hace nada y el resto sigue funcionando.

## Eventos

| Evento | `detail` | Cuándo |
|---|---|---|
| `mk:state` | `{ state, previous }` | Cambia el estado. |
| `mk:audio` | `{ connected, kind }` | Se conecta (`kind`: `'stream'` o `'element'`) o desconecta el audio. |
| `mk:error` | `{ error }` | Falla `connectMicrophone()` (permiso denegado, sin micrófono) o `connectElement()`. |

## Variables CSS

| Variable | Qué controla |
|---|---|
| `--mk-voice-aura-height` | Altura máxima (55 %). |
| `--mk-voice-aura-fade` | Duración del fundido de colores entre estados (0,9 s; 0,2 s con movimiento reducido). |
| `--mk-voice-aura-strength` | Opacidad de la capa (1; 0,78 en modo claro, donde los mismos colores pesan más). |
| `--mk-voice-aura-{estado}-{1,2,3}` | Paleta de cada estado (`idle`, `listening`, `speaking`, `thinking`). Por defecto, del tema. |
| `--mk-voice-aura-level` | La escribe el motor: el nivel dibujado (0…1), por si quieres reaccionar a él con CSS. |

## Rendimiento

Una suscripción al ticker compartido del kit por instancia, solo mientras el aura está cerca del viewport, la página está visible y hay algo que dibujar: duerme oculta y, con movimiento reducido, solo corre mientras hay audio. Cada fotograma escribe transformaciones y opacidad (y una variable); no mide nada.

## Accesibilidad

El aura es decorativa: `aria-hidden="true"`, `pointer-events: none` y por debajo del contenido. No anuncia nada; anuncia tú el estado con texto (un `role="status"` con «Escuchando», «Pensando», «Hablando»), como hacen las demos. El botón de micrófono necesita nombre y `aria-pressed`.

Con movimiento reducido no hay deriva, onda, brillo ni entrada: queda un degradado quieto cuya altura sigue el nivel directamente. Todas las funciones (estados, audio, colores, mostrar y ocultar) siguen igual.
