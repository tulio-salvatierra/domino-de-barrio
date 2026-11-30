import {resolveLegacyRevision,type CharacterRevision} from './characters/revisions';
import {legacySpeech} from './characters/legacy';
// Browser-provided generic Spanish speech; never a cloned or impersonated voice.
export function speak(text:string,enabled:boolean,seat=0,revision?:CharacterRevision){
 return speakConfigured(text,enabled,revision?resolveLegacyRevision(seat,revision).voice:legacySpeech(seat));
}
export function speakConfigured(text:string,enabled:boolean,config:{language:string;rate:number|undefined;pitch:number|undefined;volume:number}){
 if(!enabled||typeof window==='undefined'||!('speechSynthesis'in window))return;
 try{const synth=window.speechSynthesis,utterance=new SpeechSynthesisUtterance(text);const voices=synth.getVoices();utterance.voice=voices.find(v=>/^es-(VE|MX|CO)/i.test(v.lang))||voices.find(v=>v.lang.startsWith('es'))||null;utterance.lang=utterance.voice?.lang||config.language;utterance.rate=config.rate!;utterance.pitch=config.pitch!;utterance.volume=config.volume;synth.cancel();synth.speak(utterance);}catch{/* Subtitles remain available when speech is unsupported. */}
}
export function stopSpeech(){if(typeof window!=='undefined'&&'speechSynthesis'in window)window.speechSynthesis.cancel();}
