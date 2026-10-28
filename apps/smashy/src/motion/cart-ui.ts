import { gsap, reduced } from '@yewdiel21/motion-kit';
import { byId, formatMXN } from '../data/menu';
import { cart } from '../lib/cart';

/** Panel: veil .22 s power2.out + panel .34 s back.out(2.1) desde t=.06 (CRAV). Contador con rebote y píldora "Añadido" de 500 ms. */
export function createCartUi(root: HTMLElement) {
  const q = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const panel = q('[data-cart-panel]');
  const veil = q('[data-cart-veil]');
  const badge = q('[data-cart-badge]');
  const added = q('[data-cart-added]');
  const list = q('[data-cart-lines]');
  const empty = q('[data-cart-empty]');
  const total = q('[data-cart-total]');
  const countLabel = q('[data-cart-count-label]');
  const openBtn = q<HTMLButtonElement>('[data-cart-open]');
  const tpl = q<HTMLTemplateElement>('template[data-cart-line]');
  const price = (id: string) => byId(id)?.price ?? 0;

  const render = () => {
    list.replaceChildren(
      ...cart.lines.map((line) => {
        const product = byId(line.id);
        const li = tpl.content.firstElementChild!.cloneNode(true) as HTMLElement;
        li.dataset.id = line.id;
        li.querySelector('[data-name]')!.textContent = product?.name ?? line.id;
        li.querySelector('[data-qty]')!.textContent = String(line.qty);
        li.querySelector('[data-sum]')!.textContent = formatMXN(line.qty * price(line.id));
        return li;
      }),
    );
    const n = cart.count();
    badge.textContent = String(n);
    countLabel.textContent = String(n);
    total.textContent = formatMXN(cart.total(price));
    empty.hidden = n > 0;
  };

  const tl = gsap
    .timeline({ paused: true })
    .set(veil, { pointerEvents: 'auto' })
    .to(veil, { opacity: 1, duration: 0.22, ease: 'power2.out' }, 0)
    .fromTo(panel, { opacity: 0, y: 20, scale: 0.92 }, { opacity: 1, y: 0, scale: 1, duration: 0.34, ease: 'back.out(2.1)' }, 0.06);
  tl.eventCallback('onReverseComplete', () => {
    gsap.set(veil, { pointerEvents: 'none' });
    panel.hidden = true;
  });

  let isOpen = false;
  const open = () => {
    isOpen = true;
    panel.hidden = false;
    openBtn.setAttribute('aria-expanded', 'true');
    if (reduced()) tl.progress(1);
    else tl.play();
  };
  const close = () => {
    if (!isOpen) return;
    isOpen = false;
    openBtn.setAttribute('aria-expanded', 'false');
    if (reduced()) {
      tl.progress(0);
      gsap.set(veil, { pointerEvents: 'none' });
      panel.hidden = true;
    } else tl.reverse();
  };

  openBtn.addEventListener('click', () => (isOpen ? close() : open()));
  veil.addEventListener('click', close);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });
  q('[data-cart-order]').addEventListener('click', close);
  list.addEventListener('click', (e) => {
    const btn = (e.target as Element).closest<HTMLElement>('[data-inc],[data-dec]');
    const id = btn?.closest<HTMLElement>('[data-id]')?.dataset.id;
    if (!btn || !id) return;
    const line = cart.lines.find((l) => l.id === id);
    cart.setQty(id, (line?.qty ?? 0) + (btn.hasAttribute('data-inc') ? 1 : -1));
  });

  let pill: ReturnType<typeof setTimeout> | undefined;
  document.addEventListener('click', (e) => {
    const btn = (e.target as Element | null)?.closest<HTMLElement>('[data-add]');
    if (!btn?.dataset.add) return;
    cart.add(btn.dataset.add, Number(btn.dataset.qty ?? 1));
    if (!reduced()) gsap.fromTo(badge, { scale: 1.25 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' });
    added.classList.add('is-on');
    clearTimeout(pill);
    pill = setTimeout(() => added.classList.remove('is-on'), 1200);
  });

  cart.subscribe(render);
  render();
}
