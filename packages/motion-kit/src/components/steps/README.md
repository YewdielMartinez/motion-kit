# steps

El onboarding: un paso a la vez. Al cambiar de paso, los elementos del actual se van hacia abajo con blur (0.5 s, 50 ms entre ellos, `flowSoft`), se cambia el paso, se espera un frame y los del siguiente caen desde arriba. Un contador rueda hasta el número del paso (0.9 s), el foco pasa al título del paso nuevo y, mientras un paso trabaja (`busy`), el fondo de chat de dentro acelera y crece (energía 1.6, escala 1.8 en 0.8 s; vuelta en 0.6 s).

## HTML / Astro

```html
<mk-steps class="mk-steps" style="height: 100dvh">
  <mk-chat-background></mk-chat-background>
  <p>Paso <span data-mk-counter>1</span> de 3</p>
  <div class="mk-steps__track">
    <section data-mk-step>
      <h2 data-mk-flow-item>Hola</h2>
      <p data-mk-flow-item>Vamos a preparar tu cuenta.</p>
      <button class="mk-button" data-mk-flow-item data-mk-step-next>Empezar</button>
    </section>
    <section data-mk-step>
      <h2 data-mk-step-title data-mk-flow-item>¿Cómo te llamas?</h2>
      <button class="mk-button" data-mk-flow-item data-mk-step-prev>Atrás</button>
    </section>
  </div>
</mk-steps>

<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-steps', 'mk-chat-background']);
  const steps = document.querySelector('mk-steps');
  steps.addEventListener('mk:step', (event) => console.log(event.detail.index));
  // mientras guardas: steps.busy(true) … steps.busy(false); steps.next()
</script>
```

Sin custom element: `createSteps(root, opciones)`.

Partes: `[data-mk-step]` (los pasos; uno visible), `[data-mk-flow-item]` (lo que fluye dentro de un paso; sin marcas fluyen sus hijos), `[data-mk-step-title]` (recibe el foco; si no, el primer encabezado), `[data-mk-counter]`, botones `[data-mk-step-next]`, `[data-mk-step-prev]`, `[data-mk-step-goto="2"]` (1-based).

## React

```tsx
const [step, setStep] = useState(0);
const [saving, setSaving] = useState(false);

<Steps className="mk-steps" index={step} onChange={setStep} busy={saving}>
  <ChatBackground />
  <p>Paso <Steps.Counter /> de 2</p>
  <Steps.Step>
    <h2 data-mk-flow-item>Hola</h2>
    <button data-mk-flow-item onClick={() => setStep(1)}>Empezar</button>
  </Steps.Step>
  <Steps.Step>
    <h2 data-mk-flow-item>¿Cómo te llamas?</h2>
  </Steps.Step>
</Steps>
```

`Steps.Step` debe ser hijo directo de `Steps`. React escribe el `hidden` inicial y el primer número del contador; después los lleva el motor.

## API

`createSteps(root, { index, duration, animateFirst, target, onChange })` → `{ next(), prev(), goTo(i), busy(on), index, count, steps, destroy }`. `next`, `prev` y `goTo` devuelven una promesa que se cumple al terminar; si se piden varios cambios seguidos, termina en el último. Evento `mk:step` (`detail`: `index`, `previous`, `step`).

## Alineación

Por defecto los pasos van centrados en una columna de hasta 600 px (el onboarding a pantalla completa). Para un formulario dentro de una página, `align="start"` los pega arriba a la izquierda: atributo en `<mk-steps>`, `data-mk-align="start"` con la clase `.mk-steps`, prop `align="start"` en React.

## Variables CSS

`--mk-chat-background-opacity` (0.2 dentro de `.mk-steps`), `--mk-steps-align` (`align-items` de la columna y de cada paso; `center`), `--mk-steps-justify` (`justify-content`; `space-around`) y `--mk-steps-width` (ancho máximo de la columna; `600px`).

## Accesibilidad

Los pasos ocultos llevan `hidden` (fuera del árbol de accesibilidad). Al cambiar, el foco va al título del paso nuevo (con `tabindex="-1"` si hace falta) sin mover el scroll. `busy(true)` pone `aria-busy="true"`. Con movimiento reducido el paso cambia sin fluir.
