'use client';
import {useEffect,useId,useRef,useState} from 'react';
import Character from './character';
import {PERSONALITIES} from '../lib/personalities';
import {BOSS,CHAPTERS,windowLight,type Beat} from '../lib/story';

// Carmen's four windows, measured on terraza.webp (720 x 820).
const WINDOWS=[[395,435,12,17],[427,433,23,24],[388,324,17,20],[420,326,17,20]];

/** The pink house at night. Each window fills with light from the bottom up. */
export function CarmenHouse({score,from=score,view='0 40 720 780',className}:{score:number;from?:number;view?:string;className?:string}){
 const id=useId(),light=windowLight(score),before=windowLight(from),lit=light.filter(l=>l===1).length;
 return <svg className={className} viewBox={view} preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Casa de Carmen: ${lit} de 4 ventanas con luz`}>
  <defs><radialGradient id={id}><stop offset="0" stopColor="#ffc24d" stopOpacity=".75"/><stop offset="1" stopColor="#ffc24d" stopOpacity="0"/></radialGradient></defs>
  <image href="/historia/terraza.webp" width="720" height="820"/>
  {WINDOWS.map(([x,y,w,h],i)=>light[i]>0&&<g key={i} className={light[i]>before[i]?'window-on':undefined} style={{'--wait':`${.5+i*.35}s`} as React.CSSProperties}>
   {light[i]===1&&<circle cx={x+w/2} cy={y+h/2} r="46" fill={`url(#${id})`}/>}
   <rect x={x} y={y+h*(1-light[i])} width={w} height={h*light[i]} fill={light[i]===1?'#ffd873':'#c98a35'}/>
   <path d={`M${x+w/2} ${y}v${h}`} stroke="#5b2a2c" strokeWidth="2"/>
  </g>)}
  {lit===4&&<rect width="720" height="820" fill="#ffb347" opacity=".14"/>}
 </svg>;
}

/** Small house for the turn bar: the reason to win stays in view during the hand. */
export function HouseMeter({score}:{score:number}){
 const light=windowLight(score),lit=light.filter(l=>l===1).length;
 return <svg className="house-meter" viewBox="0 0 44 40" role="img" aria-label={`Casa de Carmen: ${lit} de 4 ventanas con luz`} shapeRendering="crispEdges">
  <path d="M2 9h40v4H2z" fill="#7d8792"/><path d="M5 13h34v27H5z" fill="#a8496b"/>
  {[[10,28],[26,28],[10,16],[26,16]].map(([x,y],i)=><g key={i}><rect x={x} y={y} width="9" height="9" fill="#2a1a26"/><rect x={x} y={y+9*(1-light[i])} width="9" height={9*light[i]} fill={light[i]===1?'#ffd873':'#d18f35'}/></g>)}
 </svg>;
}

/** The cursed double six, with one link per neighbor: broken once the light is back. */
function Cochina({chains}:{chains:number}){
 return <svg className="story-art" viewBox="0 0 500 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label={`La cochina dorada: le quedan ${chains} de ${CHAPTERS} cadenas`}>
  <image href="/historia/cochina.webp" width="500" height="500"/>
  <g transform="translate(250 440)" shapeRendering="crispEdges"><rect x="-150" y="-30" width="300" height="60" fill="#0d0a1a" opacity=".82"/>
  {Array.from({length:CHAPTERS},(_,i)=>{const x=(i-(CHAPTERS-1)/2)*54,broken=i<CHAPTERS-chains;return broken?<g key={i} className="chain-broken" fill="none" stroke="#ffd873" strokeWidth="7"><path d={`M${x-3}-10h-17v20h11M${x+5}-10h13v20h-17`}/></g>:<rect key={i} x={x-19} y="-10" width="38" height="20" fill="none" stroke="#aeb4c0" strokeWidth="7"/>;})}</g>
 </svg>;
}

export default function StoryScene({beats,score,chains=CHAPTERS,character=0,onCharacter,finish,onFinish,leave,onLeave}:{beats:Beat[];score:number;chains?:number;character?:number;onCharacter?:(i:number)=>void;finish:string;onFinish:()=>void;leave:string;onLeave:()=>void}){
 const [step,setStep]=useState(0),dialog=useRef<HTMLDialogElement>(null),beat=beats[step],final=step===beats.length-1;
 useEffect(()=>{const node=dialog.current;node?.showModal();return()=>node?.close();},[]);
 return <dialog ref={dialog} className="story" aria-label="Historia de La Tranca Larga" onCancel={e=>{e.preventDefault();onLeave();}}>
  <div className="story-scene">{beat.art==='tv'?<svg className="story-art" viewBox="0 40 720 780" preserveAspectRatio="xMidYMid slice" role="img" aria-label="El Mandamás grita desde un televisor viejo"><image href="/historia/tele.webp" width="720" height="820"/></svg>:beat.art==='chains'?<Cochina chains={chains}/>:<CarmenHouse className="story-art" score={score} from={step===0&&score?0:score} view={score?'90 230 480 500':undefined}/>}</div>
  <div className="story-box"><div aria-live="polite"><strong>{beat.who}</strong><p>{beat.text}</p></div>
   {beat.pick&&<div className="story-pick" role="group" aria-label="Elige tu personaje">{PERSONALITIES.map((p,i)=>i!==BOSS&&<button key={p.name} aria-pressed={character===i} onClick={()=>onCharacter?.(i)}><Character seat={i}/><span>{p.name}</span></button>)}</div>}
   <div className="story-actions"><button onClick={onLeave}>{leave}</button><button autoFocus className="primary" onClick={()=>final?onFinish():setStep(step+1)}>{final?finish:'SIGUIENTE'} →</button></div>
  </div>
 </dialog>;
}
