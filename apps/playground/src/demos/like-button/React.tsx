import { useState } from 'react';
import { LikeButton } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const POSTS = [
  { id: 1, author: 'Ana', text: 'Terminé la guía de microinteracciones: curvas, duraciones y cuándo no animar.', likes: 42 },
  { id: 2, author: 'Luis', text: 'El modo oscuro del panel ya respeta los tonos de superficie.', likes: 9 },
  { id: 3, author: 'Marta', text: '¿Alguien probó el rasca y gana en móvil? Funciona con el dedo.', likes: 1204 },
];

export default function Demo() {
  const [liked, setLiked] = useState<Record<number, boolean>>({ 2: true });
  return (
    <div className="ui-demo">
      {POSTS.map((post) => (
        <article key={post.id} className="ui-card" style={{ gap: '0.75rem' }}>
          <div className="ui-split">
            <span className="ui-avatar" aria-hidden="true">
              {post.author[0]}
            </span>
            <div>
              <h3>{post.author}</h3>
              <p className="ui-meta">{post.text}</p>
            </div>
          </div>
          <div className="ui-row">
            <LikeButton liked={Boolean(liked[post.id])} count={post.likes + (liked[post.id] ? 1 : 0)} onChange={(next) => setLiked((all) => ({ ...all, [post.id]: next }))} />
          </div>
        </article>
      ))}
    </div>
  );
}
