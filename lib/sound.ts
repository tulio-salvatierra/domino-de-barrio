export type Cue='tile'|'slam'|'deal'|'pass'|'win'|'lose'|'select'|'fire'|'thunder'|'blackout'|'burglar'|'oinc'|'window';
export function sound(audio:AudioContext|null,cue:Cue){if(!audio)return;void audio.resume().catch(()=>{});const now=audio.currentTime;
 const tone=(hz:number,at:number,duration:number,volume=.045)=>{const o=audio.createOscillator(),g=audio.createGain();o.type='square';o.frequency.value=hz;g.gain.setValueAtTime(volume,now+at);g.gain.exponentialRampToValueAtTime(.001,now+at+duration);o.connect(g);g.connect(audio.destination);o.start(now+at);o.stop(now+at+duration);};
 if(cue==='blackout'){[180,100,50].forEach((hz,i)=>tone(hz,i*.16,.25,.025));return;}
 if(cue==='burglar'){[330,392,330,262].forEach((hz,i)=>tone(hz,i*.13,.09,.02));return;}
 if(cue==='fire'||cue==='thunder'){[75,55,40].forEach((hz,i)=>tone(hz,i*.13,.36,.05));if(cue==='thunder')tone(32,.2,.65,.07);}
 if(cue==='win'){[523,659,784,1047].forEach((hz,i)=>tone(hz,i*.11,.2));return;}
 if(cue==='lose'){[392,330,262].forEach((hz,i)=>tone(hz,i*.12,.16,.025));return;}
 if(cue==='window'){[660,990].forEach((hz,i)=>tone(hz,i*.09,.14,.03));return;}
 // Two short snorts: a low saw tone chopped by a fast flutter.
 if(cue==='oinc'){for(const [at,hz] of [[.16,150],[.36,115]]){const o=audio.createOscillator(),flutter=audio.createOscillator(),depth=audio.createGain(),g=audio.createGain();o.type='sawtooth';o.frequency.setValueAtTime(hz*1.5,now+at);o.frequency.exponentialRampToValueAtTime(hz,now+at+.15);flutter.type='square';flutter.frequency.value=34;depth.gain.value=.05;g.gain.value=.055;flutter.connect(depth);depth.connect(g.gain);o.connect(g);g.connect(audio.destination);for(const node of [o,flutter]){node.start(now+at);node.stop(now+at+.16);}}return;}
 if(cue==='pass'){tone(220,0,.055,.025);tone(165,.06,.07,.02);return;}
 if(cue==='select'){tone(700,0,.035,.018);return;}
 const knock=(at:number,heavy=false)=>{const duration=heavy?.2:.08,n=audio.createBuffer(1,Math.floor(audio.sampleRate*duration),audio.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(audio.sampleRate*(heavy?.026:.008)));const source=audio.createBufferSource(),g=audio.createGain(),filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=heavy?1400:3200;source.buffer=n;g.gain.value=heavy?.5:.18;source.connect(filter);filter.connect(g);g.connect(audio.destination);source.start(now+at);if(heavy){tone(88,at,.12,.075);tone(132,at+.025,.075,.04);}};
 if(cue==='deal'){for(let i=0;i<7;i++)knock(i*.095);return;}knock(0,['slam','fire','thunder'].includes(cue));if(cue==='slam'){tone(880,.11,.07,.025);tone(1320,.18,.1,.02);}
}
