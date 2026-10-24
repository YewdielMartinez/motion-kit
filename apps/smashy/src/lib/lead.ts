import { createDialog, type DialogInstance } from '@yewdiel21/motion-kit';

let dialog: DialogInstance | null = null;

/** Abre "¿Quieres una web así?" creciendo desde `origin` (morph del kit). */
export function openLead(origin: HTMLElement | null = null) {
  dialog ??= createDialog(document.querySelector<HTMLElement>('[data-lead-dialog]'), { triggers: false });
  dialog.open(origin);
}

// Delegado en document: sobrevive a la navegación. Cualquier [data-lead] (CTA, apps de reparto, "Pedir") lo abre.
document.addEventListener('click', (event) => {
  const trigger = (event.target as Element | null)?.closest<HTMLElement>('[data-lead]');
  if (!trigger) return;
  event.preventDefault();
  openLead(trigger);
});
