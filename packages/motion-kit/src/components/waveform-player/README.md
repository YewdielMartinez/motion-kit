# Waveform Player

Reproductor real de `HTMLAudioElement` con onda de barras redondeadas, botón reproducir/pausar, posición nativa accesible, tiempo actual/duración y velocidad opcional. No inicia solo ni solicita el micrófono.

```tsx
import { WaveformPlayer } from '@yewdiel21/motion-kit/react';
import '@yewdiel21/motion-kit/css/components/waveform-player';

<WaveformPlayer src="/audio/mensaje.wav" peaks={[.2, .5, .9, .4]} label="mensaje de Ana" />
```

```html
<mk-waveform-player src="/audio/mensaje.wav" peaks="[0.2,0.5,0.9,0.4]" label="mensaje de Ana"></mk-waveform-player>
<script type="module">
  import { defineWaveformPlayer } from '@yewdiel21/motion-kit/elements';
  defineWaveformPlayer();
</script>
```

Los picos son amplitudes normalizadas **suministradas por la aplicación**, por ejemplo desde el servidor o un proceso previo. El componente no descarga ni analiza el archivo para calcularlos. Acota amplitudes a 0…1 y muestra las primeras 256 barras; sin picos muestra barras neutras iguales. El progreso y la duración sí proceden del audio real. Usa un archivo o una URL compatible con el navegador.

`createWaveformPlayer(root, options)` devuelve `play(): Promise<boolean>`, `pause()`, `seek(seconds)`, `update(partialOptions)`, `state`, `audio` y `destroy()`. `play` resuelve `false` cuando falla, se cancela o falta una fuente; los rechazos del navegador se capturan y se muestran en el estado. `seek` se acota a la duración; antes de metadatos o con duración infinita no hace nada. `audio` es el elemento real y pasa a `null` tras destruir. `state` es una copia: `{ status, currentTime, duration, playbackRate, error }`. El estado puede ser `idle`, `loading`, `ready`, `playing`, `paused`, `ended` o `error`; el siguiente play tras finalizar vuelve al inicio.

Opciones: `src`, `peaks`, `label` (nombre accesible), `disabled`, `playbackRates` (por defecto `[1, 1.5, 2]`, `false` oculta el control; tasas válidas 0.25…4), `onStateChange`, `onTimeUpdate`, `onPlay`, `onPause`, `onEnded`, `onError`. Los callbacks reciben una copia del estado. `onStateChange` informa transiciones de estado; `onTimeUpdate` informa reproducción/búsqueda. Eventos DOM burbujeantes: `mk:audio-statechange`, `mk:audio-play`, `mk:audio-pause`, `mk:audio-ended`, `mk:audio-error`, `mk:audio-timeupdate`, con el estado en `detail`.

React admite `instanceRef` y actualiza las opciones/callbacks sin recrear el audio. El custom element expone los mismos métodos, `state`, `audio` y `instance`; los atributos son reactivos (`playback-rates` y `peaks` son JSON). Cambiar solamente picos, etiquetas o callbacks conserva fuente, tiempo y reproducción. Cambiar `src` pausa, cancela solicitudes y reinicia tiempo/duración. `destroy()` detiene el audio, vacía la fuente, retira listeners/animaciones y conserva el DOM ajeno.

El slider nativo conserva teclado (flechas, Home/End), toque y semántica accesible; su nombre incluye `label` y su valor se anuncia como tiempo. Carga, errores y finalización usan un estado discreto; los tiempos no se anuncian continuamente. El pequeño resorte GSAP del botón se omite con movimiento reducido. Comparte el lenguaje del equalizer: pista tonal, barras en píldora remuestreadas al ancho (media de los picos suministrados, sin inventar datos), cabezal recortado que crece al pasar el puntero y al arrastrar, y barras que rebotan al cruzar el cabezal. Tokens locales: `--mk-wave-color` (reproducido y cabezal, texto por defecto), `--mk-wave-track` (pendiente), `--mk-wave-surface` (pista); el resto usa los colores, tipografía y superficies del tema.

Tipos: `WaveformPlayerOptions`, `WaveformPlayerInstance`, `WaveformPlayerState`, `WaveformPlayerStatus`, `WaveformPlayerProps`. El componente reproduce contenido provisto por la aplicación: agrega una transcripción cerca del reproductor cuando el audio contenga información hablada.
