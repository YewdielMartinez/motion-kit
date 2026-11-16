import { useId, useRef, useState } from 'react';
import { AddToCart, RadioGroup } from '@yewdiel21/motion-kit/react';
import type { AddToCartInstance } from '@yewdiel21/motion-kit';
import { useCustomize } from '../../lib/use-customize';
import './new-demos.css';
import './commerce-demo.css';

const FLIGHTS = [{ value: 'box', label: 'Caja' }, { value: 'dot', label: 'Círculo' }];

export default function CommerceShowcase() {
  const customize = useCustomize();
  const [flight, setFlight] = useState<'box' | 'dot'>('box');
  const cartId = `demo-cart-${useId().replace(/[^a-z0-9]/gi, '')}`;
  const instance = useRef<AddToCartInstance | null>(null);
  const [message, setMessage] = useState('Agrega un producto y sigue su recorrido hasta el carrito.');
  return <article className="mk-showcase commerce-demo" data-mk-cart-item>
    <header className="mk-showcase__head"><div><p className="mk-showcase__eyebrow">Pequeños placeres</p><h3>Un sonido para tu espacio</h3></div>
      <button type="button" className="commerce-demo__cart" id={cartId} data-mk-cart-target aria-label="Carrito de la demo" onClick={() => setMessage(`Tienes ${instance.current?.count ?? 0} productos en el carrito.`)}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="m3 4 2 1 2 12h12l2-9H6M9 21h.01M18 21h.01" strokeLinecap="round" strokeLinejoin="round" /></svg><span>Carrito</span><span className="commerce-demo__count" data-mk-cart-count>0</span></button>
    </header>
    <div className="commerce-demo__product"><img src="/demo-speaker.svg" alt="Bocina portátil verde salvia con asa y rejilla circular" data-mk-cart-image /></div>
    <div className="commerce-demo__details"><div><h3>Nube Mini</h3><p>Audio portátil · Salvia · Edición estudio</p></div><strong className="commerce-demo__price">$1,299</strong></div>
    <div className="commerce-demo__actions"><AddToCart target={`#${cartId}`} instanceRef={instance} variant={flight} dot={customize.dot === 'image' ? 'image' : 'plain'} data-customize-target onLand={count => setMessage(`${count} ${count === 1 ? 'producto agregado' : 'productos agregados'}. Ya están en tu carrito.`)}><button type="button" className="commerce-demo__add">Agregar al carrito <span aria-hidden="true">↗</span></button></AddToCart>
      <button type="button" className="mk-showcase__button" onClick={() => { instance.current?.setCount(0); setMessage('Carrito vacío. Puedes probarlo de nuevo.'); }}>Vaciar</button>
      <RadioGroup className="commerce-demo__flight" items={FLIGHTS} value={flight} onChange={value => setFlight(value === 'dot' ? 'dot' : 'box')} name="commerce-flight" label="Recorrido al carrito" variant="pill" entrance={false} /></div>
    <p className="mk-showcase__hint commerce-demo__note" role="status">{message}</p>
  </article>;
}
