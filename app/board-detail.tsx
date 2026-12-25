'use client';
import {useEffect,useRef,type ComponentProps} from 'react';
import Board from './board';

/** Native modal keeps background play controls inert while a player studies the table. */
export default function BoardDetail({onClose,hand,...board}:ComponentProps<typeof Board>&{hand:number;onClose:()=>void}) {
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const node=dialog.current;node?.showModal();return()=>{node?.close();document.querySelector<HTMLButtonElement>('.table-expand')?.focus();};},[]);
 return <dialog ref={dialog} className="board-detail" aria-labelledby="board-detail-title" onCancel={e=>{e.preventDefault();onClose();}}>
  <header><div><h2 id="board-detail-title">Mesa ampliada</h2><small>Mano {hand} · ↶ Antihorario</small></div><button autoFocus onClick={onClose} aria-label="Cerrar mesa ampliada">✕</button></header>
  <p>Desliza la mesa para revisar las fichas y ambos extremos.</p>
  <div className="board-detail-scroll" tabIndex={0} role="region" aria-label="Mesa ampliada, desplazable"><Board {...board} expanded/></div>
 </dialog>;
}
