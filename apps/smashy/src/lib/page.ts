export interface Destroyable {
  destroy(): void;
}

const live: Destroyable[] = [];
let wired = false;

function wire() {
  if (wired) return;
  wired = true;
  document.addEventListener('astro:before-swap', () => {
    for (const item of live.splice(0)) item.destroy();
  });
}

/** Monta `factory` en cada coincidencia tras cada navegación y la destruye antes del siguiente swap. */
export function onPage<T extends Element = HTMLElement>(selector: string, factory: (el: T) => Destroyable | void) {
  wire();
  document.addEventListener('astro:page-load', () => {
    for (const el of document.querySelectorAll<T>(selector)) {
      const made = factory(el);
      if (made) live.push(made);
    }
  });
}

/** Monta una sola vez: para elementos con transition:persist que sobreviven a la navegación. */
export function onPersist<T extends Element = HTMLElement>(selector: string, factory: (el: T) => void) {
  const run = () => {
    document.removeEventListener('astro:page-load', run);
    for (const el of document.querySelectorAll<T>(selector)) factory(el);
  };
  document.addEventListener('astro:page-load', run);
}
