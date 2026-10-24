import { useState } from 'react';
import { Pagination } from '@yewdiel21/motion-kit/react';
export default function Demo(){const [page,setPage]=useState(4);return <div style={{display:'grid',gap:'2rem',padding:'3rem 0'}}><p className="demo-label">Paginación · React</p><div style={{padding:'2rem',borderRadius:'2rem',background:'var(--mk-surface-2)'}}><h2>Página {page}</h2><p className="demo-label">La selección controla esta vista.</p></div><Pagination totalPages={30} page={page} onChange={setPage}/></div>;}
