import { useState } from 'react';
import { Quantity } from '@yewdiel21/motion-kit/react';
export default function Demo(){const [value,setValue]=useState(1);return <div style={{display:'grid',gap:'2rem',justifyItems:'center',padding:'3rem 0'}}><p className="demo-label">Cantidad · control React</p><h2 style={{fontSize:'2.5rem'}}>Un poco más.</h2><Quantity value={value} min={1} max={9} onChange={setValue}/><output aria-live="polite">{value} {value===1?'pieza':'piezas'} · máximo 9</output></div>;}
