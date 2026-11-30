'use client';
import {useEffect,useRef,useState} from 'react';
/** Original, synthesized 4-bar salsa montuno and 2–3 clave; no third-party recording. */
export default function SalsaRadio({muted=false}:{muted?:boolean}){
 const [playing,setPlaying]=useState(false),[volume,setVolume]=useState(.28);const context=useRef<AudioContext|null>(null),master=useRef<GainNode|null>(null),attempted=useRef(false);
 const [audioStatus,setAudioStatus]=useState('La música inicia al entrar a la mesa.');
 function unlock(){try{const audio=context.current??new AudioContext();context.current=audio;void audio.resume().then(()=>setAudioStatus(audio.state==='running'?'Salsa activa':'Pulsa LO-FI SALSA para activar audio.')).catch(()=>setAudioStatus('Pulsa LO-FI SALSA para activar audio.'));return audio;}catch{setAudioStatus('Audio no disponible en este navegador.');return null;}}
 useEffect(()=>{const start=()=>{if(attempted.current)return;attempted.current=true;if(unlock())setPlaying(true);};window.addEventListener('ddb-audio-start',start);return()=>window.removeEventListener('ddb-audio-start',start);},[]);
 useEffect(()=>{if(master.current)master.current.gain.value=muted?0:volume;},[volume,muted]);
 useEffect(()=>{if(!playing)return;let audio:AudioContext;try{audio=context.current??new AudioContext();context.current=audio;}catch{setPlaying(false);return;}
 const gain=audio.createGain(),filter=audio.createBiquadFilter();gain.gain.value=muted?0:volume;master.current=gain;filter.type='lowpass';filter.frequency.value=2600;gain.connect(filter);filter.connect(audio.destination);void audio.resume().catch(()=>setAudioStatus('Pulsa LO-FI SALSA para activar audio.'));let step=0,next=audio.currentTime+.06;
 const note=(hz:number,time:number,len:number,level:number,type:OscillatorType='triangle')=>{const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=hz;g.gain.setValueAtTime(.0001,time);g.gain.exponentialRampToValueAtTime(level,time+.008);g.gain.exponentialRampToValueAtTime(.0001,time+len);o.connect(g);g.connect(gain);o.start(time);o.stop(time+len+.02);};
 const tick=()=>{if(next<audio.currentTime-.2)next=audio.currentTime+.02;while(next<audio.currentTime+.2){const bar=Math.floor(step/16)%4,s=step%16,root=[130.81,174.61,196,130.81][bar];
 if([0,3,6,10,12,15].includes(s))for(const ratio of [2,2.5,3])note(root*ratio,next,.19,.055);
 if([0,6,10,14].includes(s))note(root*(s===10?1.5:1),next,.25,.11,'sine');
 if(([0,6,12,20,26] as number[]).includes(step%32))note(1800,next,.035,.09,'sine');
 if(s%2===0)note(s%4===0?190:260,next,.055,.07,'sine');
 note(5200,next,.018,s%2?.012:.025,'square');step++;next+=60/84/4;}};
 tick();const timer=setInterval(tick,40);return()=>{clearInterval(timer);master.current=null;context.current=null;void audio.close();};
 // Volume is updated through the master gain, preserving the musical position.
 },[playing]);
 return <div className="salsa-radio"><button aria-pressed={playing} onClick={()=>{attempted.current=true;if(!playing){if(unlock())setPlaying(true);}else{setPlaying(false);setAudioStatus('Música en pausa.');}}}>{playing?'♫ PAUSAR':'♫ LO-FI SALSA'}</button><label>Volumen <input aria-label="Volumen de salsa" type="range" min="0" max="0.5" step="0.01" value={volume} onChange={e=>setVolume(Number(e.target.value))}/></label><small role="status">{muted?'Música silenciada por SONIDO OFF':audioStatus}</small></div>;
}
