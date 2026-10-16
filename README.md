# motion-kit

Recetas de movimiento reutilizables —resortes, carrusel curvo con inercia, pilas, palabras elásticas, flowIn, footer que se estira, menú radial— para **Astro/HTML** y **React/Next.js**. Privado: `@yewdielmartinez/motion-kit` en GitHub Packages.

Cada receta es `createX(root, opciones) → { destroy, …controles }` en TypeScript sobre GSAP. `autoInit()` (atributos `data-mk`) y los hooks de React solo la envuelven, así que el comportamiento es el mismo en cualquier framework.

| Receta | Qué hace |
|---|---|
| `spring-cards` | Tarjetas en abanico con resorte que el cursor empuja |
| `curved-carousel` | Carrusel en arco: arrastre con inercia, snap, bucle, rueda y teclado |
| `pile` | Proyecto como pila de capas giradas que escala al entrar |
| `words` | Palabras o letras que crecen desde la base con rebote |
| `flow` | Hijos que caen desenfocados con escalonado (Stepbro flowIn) |
| `pop` | Un elemento entra escalando con rebote |
| `fit-text` | Una línea de texto que llena el ancho de su contenedor |
| `stretch-footer` | Footer fijo detrás de la página cuyo título se estira con el scroll |
| `radial-menu` | Botón redondo con opciones en arco |
| `pill` | Botón píldora y enlaces que se estiran (solo CSS) |

Cada receta tiene su README con markup, opciones y origen en [`packages/motion-kit/src/recipes/`](packages/motion-kit/src/recipes/).

## Instalar

### Como paquete

1. Un token de GitHub (classic) con `read:packages`.
2. `.npmrc` en el proyecto:

   ```ini
   @yewdielmartinez:registry=https://npm.pkg.github.com
   //npm.pkg.github.com/:_authToken=${NPM_TOKEN}
   ```

3. `NPM_TOKEN` en tu entorno local y en Vercel (Project → Settings → Environment Variables).
4. `npm i @yewdielmartinez/motion-kit gsap`

### Como código propio

Con el paquete instalado (o con `pnpm dlx @yewdielmartinez/motion-kit`):

```sh
npx motion-kit list
npx motion-kit add curved-carousel spring-cards --react --dir src/motion-kit
```

`add` copia la receta, solo el núcleo que importa, la CSS base y (con `--react`) el hook, con imports relativos: compila tal cual y a partir de ahí el código es tuyo. No sobrescribe sin `--force`.

## Usar

```html
<!-- <head>: oculta las entradas hasta que el JS arranca (y las muestra si falla) -->
<script is:inline set:html={MK_HEAD_SCRIPT} />
```

**Astro / HTML**

```astro
---
import '@yewdielmartinez/motion-kit/css';
---
<h2 data-mk="words">Selected <span>work.</span></h2>
<div data-mk="curved-carousel" data-mk-friction=".85">…<button data-mk-slide>…</button>…</div>

<script>
  import { autoInit } from '@yewdielmartinez/motion-kit/auto';
  autoInit();
  document.addEventListener('mk:select', (e) => console.log(e.detail.index));
</script>
```

**React / Next.js**

```tsx
'use client';
import '@yewdielmartinez/motion-kit/css';
import { useCurvedCarousel } from '@yewdielmartinez/motion-kit/react';

export function Work() {
  const ref = useRef<HTMLDivElement>(null);
  const carousel = useCurvedCarousel(ref, { onSelect: (i) => open(i) });
  return <div ref={ref} data-mk="curved-carousel">{/* data-mk-slide … */}</div>;
}
```

Mantén `data-mk` en el markup también en React: los estados iniciales de la CSS dependen de él y evitan el destello antes de hidratar.

## Skill de Claude

```sh
npx motion-kit skill            # en .claude/skills/ del proyecto
npx motion-kit skill --global   # en ~/.claude/skills/
```

Después basta con pedir "pon el carrusel curvo de Spencer en la sección de proyectos": la skill conoce el markup, las opciones y las reglas de cada receta.

## Desarrollo

```sh
pnpm install
pnpm test        # vitest: matemática, recetas, autoInit, hooks y CLI
pnpm typecheck
pnpm build       # dist/ (ESM + tipos) y dist/index.css
pnpm dev         # playground: cada receta en vanilla y React lado a lado
pnpm screens     # capturas del playground a 1440/390 px y con movimiento reducido
```

## Publicar

```sh
pnpm --filter @yewdielmartinez/motion-kit version patch   # o minor/major
git push --follow-tags
```

El workflow `release` publica en GitHub Packages al subir un tag `v*`.

## Hoja de ruta

- **v0.2** — Stepbro núcleo: diálogo que nace del botón (morph), indicador de tabs, contador, reflow con Flip.
- **v0.3** — Stepbro avanzado desde Kayro: chat, ventana líquida, toasts, arrastrar para cerrar, ventana flotante, slot-text.
- **v0.4** — El portfolio y Kayro consumen el paquete.

Créditos y alcance en [NOTICE](NOTICE).
