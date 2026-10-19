import { useState } from 'react';
import { Island } from '@yewdiel21/motion-kit/react';

const cards = [
  ['Auriculares', '01'],
  ['Estuche', '02'],
];

export default function Demo() {
  const [active, setActive] = useState<string | null>(null);
  return (
    <div className="demo-stack">
      <div className="island-stage light">
        <Island
          contained
          brand={<a href="#inicio">island</a>}
          cta={{ href: '#producto', label: 'Comprar' }}
          onChange={setActive}
          panels={[
            {
              name: 'menu',
              label: 'Menú',
              content: (
                <>
                  <div className="mk-island__row" data-mk-island-item>
                    {cards.map(([name, n]) => (
                      <a key={n} className="mk-island-card" href={`#${n}`}>
                        <span>{name}</span>
                        <span className="mk-island-card__visual" aria-hidden="true">
                          {n}
                        </span>
                      </a>
                    ))}
                  </div>
                  <div className="mk-island__foot" data-mk-island-item>
                    <span>React</span>
                    <span>&lt;Island panels /&gt;</span>
                  </div>
                </>
              ),
            },
            {
              name: 'cart',
              label: 'Carrito',
              light: true,
              icon: (
                <span className="mk-icon" aria-hidden="true">
                  shopping_bag
                </span>
              ),
              content: (
                <div className="island-empty" data-mk-island-item>
                  <p>Carrito vacío</p>
                </div>
              ),
            },
          ]}
        />
        <p className="island-copy">Fondo claro: el cristal sigue siendo gris translúcido.</p>
      </div>
      <p className="out">Abierto: {active ?? 'ninguno'}</p>
    </div>
  );
}
