import { useRef } from 'react';
import { useImageZoom } from '@yewdiel21/motion-kit/react';
import { ART } from './art';
function Card({name,src,index}:{name:string;src:string;index:number}) {
  const ref=useRef<HTMLButtonElement>(null); useImageZoom(ref);
  return <button ref={ref} type="button" className="mk-image-zoom" style={{display:'grid',justifyItems:'center',gap:'1rem',border:0,borderRadius:'2rem',padding:'2.5rem',background:index?'var(--mk-accent-soft)':'var(--mk-secondary-soft)',color:index?'var(--mk-on-accent-soft)':'var(--mk-on-secondary-soft)',cursor:'pointer'}}>
    <span data-mk-zoom-frame style={{width:'10rem',height:'10rem',borderRadius:'50%'}}><img src={src} width="400" height="400" alt={'Ilustración '+name}/></span>
    <strong style={{fontSize:'1.5rem',textTransform:'uppercase'}}>{name}</strong>
  </button>;
}
export default function Demo(){return <div style={{display:'grid',gap:'1.25rem'}}><p className="demo-label">Frame 1 → 1.1 · imagen 1.2 → 1 · 1 s</p>{ART.map(([name,src],i)=><Card key={name} name={name} src={src} index={i}/>)}</div>;}
