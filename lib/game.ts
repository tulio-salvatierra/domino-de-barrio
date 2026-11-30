import {personality,dramaLevel} from './personalities';
import {pinCharacterRevisions,resolveLegacyRevision,type CharacterRevision} from './characters/revisions';
export type Tile = { id: string; a: number; b: number };
export type Player = { name: string; token: string; bot: boolean; ready: boolean; character?:number };
export type Side = 'left' | 'right';
export const PHRASES = personality(0).slam;
export type GameEvent={id:number;seat:number;text:string;slam:boolean;kind?:'play'|'pass'|'deal';auraTier?:number;auraAwarded?:boolean;tileId?:string;phraseLevel?:number;hand?:number};
export type Game = {
 handStart?:{scores:number[];aura:number[]};
 boardAnchor?:{hand:number;id:string}; events?:GameEvent[]; dialogueCounters?:Record<string,number>; characterRevisions?:CharacterRevision[];
  telemetry?:{createdAt:number|null;startedByDay:Record<string,number>;completedByDay:Record<string,number>}; roomMode?:'duo'|'four'; players: (Player | null)[]; host: number; direction: -1;
  phase: 'lobby' | 'playing' | 'hand-end' | 'match-end' | 'closed';
  hands: Tile[][]; board: Tile[]; turn: number; opener: number;
  scores: number[]; aura: number[]; slammed: boolean[]; passes: number;
  slamCounts: number[]; hand: number; winner: number | null; points: number; result: string;
  event: GameEvent;
};
export function deck(): Tile[] { const d: Tile[] = []; for (let a=0;a<=6;a++) for(let b=a;b<=6;b++) d.push({id:`${a}-${b}`,a,b}); return d; }
export function nextSeat(seat: number) { return (seat+3)%4; }
export function dots(hand: Tile[]) { return hand.reduce((n,t)=>n+t.a+t.b,0); }
export function createGame(name: string, token: string): Game {
  return { players:[{name,token,bot:false,ready:true},null,null,null],host:0,direction:-1,phase:'lobby',hands:[[],[],[],[]],board:[],turn:0,opener:0,scores:[0,0],aura:[0,0,0,0],slammed:[false,false,false,false],passes:0,slamCounts:[0,0,0,0],hand:0,winner:null,points:0,result:'',event:{id:0,seat:0,text:'La mesa está abierta.',slam:false} };
}
/** Reject persisted pins this server cannot resolve before any room-side effect. */
export function assertGameRevisions(g:Game){
 if(g.characterRevisions!==undefined)pinCharacterRevisions(g.players.map((p,i)=>p?.character??i),g.hand,g.characterRevisions);
}
export function say(g: Game, seat: number, text: string, slam=false, kind:'play'|'pass'|'deal'='play',auraTier=0,auraAwarded=false) { g.event={id:g.event.id+1,seat,text,slam,kind,auraTier,auraAwarded,hand:g.hand};g.events=[...(g.events??[]),g.event].slice(-64); }
export function deal(g: Game, first=false, rng?:()=>number) {
  // New tables select the reviewed active revision once. Old serialized games
  // without pins remain on revision 1, including after a later deployment.
  g.characterRevisions=pinCharacterRevisions(g.players.map((p,i)=>p?.character??i),g.hand,g.characterRevisions);
  g.handStart={scores:[...g.scores],aura:[...g.aura]};
  g.direction=-1;
  const d=deck();
  const random=rng || (()=> { const u=new Uint32Array(1); crypto.getRandomValues(u); return u[0]/4294967296; });
  for(let i=d.length-1;i>0;i--) {const j=Math.floor(random()*(i+1)); [d[i],d[j]]=[d[j],d[i]];}
  g.hands=[d.slice(0,7),d.slice(7,14),d.slice(14,21),d.slice(21)];
  g.board=[];g.boardAnchor=undefined;g.passes=0;g.slammed=[false,false,false,false];g.hand++;g.winner=null;g.points=0;g.result='';g.phase='playing';
  if(first) g.opener=g.hands.findIndex(h=>h.some(t=>t.a===6&&t.b===6));
  g.turn=g.opener; say(g,g.turn,first?'La primera salida es con doble seis.':'¡Nueva mano! La salida es libre.',false,'deal');
}
export function legal(g: Game, seat: number): {id:string;side:Side}[] {
  if(g.phase!=='playing'||seat!==g.turn) return [];
  const out:{id:string;side:Side}[]=[];
  for(const t of g.hands[seat]) {
    if(!g.board.length) { if(g.hand!==1 || (t.a===6&&t.b===6)) out.push({id:t.id,side:'right'}); }
    else { const l=g.board[0].a, r=g.board[g.board.length-1].b;
      if(t.a===l||t.b===l) out.push({id:t.id,side:'left'});
      if(t.a===r||t.b===r) out.push({id:t.id,side:'right'});
    }
  } return out;
}
function finish(g: Game, team: number|null, seat: number|null, blocked: boolean, lastSlam=false) {
  g.winner=team;g.points=team===null?0:g.hands.reduce((n,h,i)=>i%2!==team?n+dots(h):n,0);
  if(team!==null) {
    g.scores[team]+=g.points;
    g.slammed.forEach((s,i)=>{if(s&&i%2===team) g.aura[i]+=(!blocked&&i===seat&&lastSlam)?5:3;});
    if(blocked) {
      const eligible=[0,1,2,3].filter(i=>i%2===team);
      let cursor=nextSeat(g.opener);const order:number[]=[];
      for(let i=0;i<4;i++){order.push(cursor);cursor=nextSeat(cursor);}
      eligible.sort((a,b)=>dots(g.hands[a])-dots(g.hands[b])||order.indexOf(a)-order.indexOf(b));g.opener=eligible[0];
    } else g.opener=seat!;
  }
  g.phase=team!==null&&g.scores[team]>=100?'match-end':'hand-end';
  g.result=team===null?'Tranca empatada. Sin puntos; sale el mismo jugador.':`${blocked?'¡Tranca!':'¡Dominó!'} Equipo ${team+1} suma ${g.points} puntos.`;
  if(g.phase==='match-end') g.result+= ' ¡Partida ganada!';
}
function gameCharacter(g:Game,seat:number){
 const pins=pinCharacterRevisions(g.players.map((p,i)=>p?.character??i),g.hand,g.characterRevisions);
 return resolveLegacyRevision(g.players[seat]?.character??seat,pins[seat]);
}
export function play(g:Game, seat:number,id:string,side:Side,slam=false,phrase=0) {
  if(!legal(g,seat).some(m=>m.id===id&&m.side===side)) throw new Error('Esa jugada no es válida.');
  const firstSlam=slam&&!g.slammed[seat];
  const lines=gameCharacter(g,seat).dialogue.slam;
  if(!Number.isInteger(phrase)||phrase<0||phrase>=lines.length) throw new Error('Frase no válida.');
  const i=g.hands[seat].findIndex(t=>t.id===id);let t={...g.hands[seat].splice(i,1)[0]};
  if(g.board.length) {
    if(side==='left' ? t.b!==g.board[0].a : t.a!==g.board[g.board.length-1].b) [t.a,t.b]=[t.b,t.a];
  }
  if(g.boardAnchor?.hand!==g.hand||!g.board.some(t=>t.id===g.boardAnchor?.id))
    g.boardAnchor={hand:g.hand,id:g.events?.find(e=>e.tileId&&e.hand===g.hand)?.tileId??g.board[0]?.id??id};
  if(side==='left')g.board.unshift(t);else g.board.push(t);
  g.passes=0;
  g.slamCounts??=[0,0,0,0];
  if(slam){g.slamCounts[seat]++;if(firstSlam){g.slammed[seat]=true;g.aura[seat]++;}}
  say(g,seat,slam?lines[phrase]:`${g.players[seat]?.name} jugó ${id}.`,slam,'play',slam?dramaLevel(g.slamCounts[seat]):0,firstSlam);
  g.event.tileId=id;
  if(!g.hands[seat].length) finish(g,seat%2,seat,false,firstSlam);else g.turn=nextSeat(seat);
}
export function pass(g:Game,seat:number) {
  if(g.phase!=='playing'||g.turn!==seat||legal(g,seat).length) throw new Error('Solo puedes pasar si no tienes jugada.');
  const line=nextDialogue(g,seat,'pass');
  say(g,seat,line,false,'pass');g.event.phraseLevel=phraseLevel(g);g.passes++;g.turn=nextSeat(seat);
  if(g.passes===4){const totals=[dots(g.hands[0])+dots(g.hands[2]),dots(g.hands[1])+dots(g.hands[3])];finish(g,totals[0]===totals[1]?null:totals[0]<totals[1]?0:1,null,true);}
}
export function botMove(g:Game) {
  const seat=g.turn,moves=legal(g,seat);
  if(!moves.length) return pass(g,seat);
  // Bots evaluate only their own hand and the public board.
  const h=g.hands[seat];
  moves.sort((a,b)=> {const score=(m:{id:string;side:Side})=>{const t=h.find(t=>t.id===m.id)!;return dots([t])+h.filter(x=>x.id!==t.id&&(x.a===t.a||x.b===t.b)).length*2;};return score(b)-score(a);});
  const m=moves[0];playAutomatic(g,seat,m.id,m.side);
}
export function view(g:Game,seat:number,revision=0) {
  const {hands,players,telemetry: _telemetry,dialogueCounters:_dialogueCounters,...rest}=g;
  return {...rest,players:players.map(p=>p?{name:p.name,bot:p.bot,ready:p.ready,character:p.character??players.indexOf(p)}:null),counts:hands.map(h=>h.length),handTiles:g.phase==='closed'?[]:hands[seat],revealed:g.phase==='hand-end'||g.phase==='match-end'?hands:null,seat,revision,moves:legal(g,seat)};
}
export type View = ReturnType<typeof view>;

/** Server-recorded counters are committed with the room's optimistic revision. */
export function chicagoDay(now=Date.now()){const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);return ['year','month','day'].map(k=>parts.find(p=>p.type===k)!.value).join('-');}
export function recordRoomTransition(g:Game,previousPhase:Game['phase'],now=Date.now()){
 const stats=g.telemetry??={createdAt:null,startedByDay:{},completedByDay:{}};const day=chicagoDay(now);
 if((previousPhase==='lobby'||previousPhase==='match-end')&&g.phase==='playing')stats.startedByDay[day]=(stats.startedByDay[day]||0)+1;
 if(previousPhase!=='match-end'&&g.phase==='match-end')stats.completedByDay[day]=(stats.completedByDay[day]||0)+1;
}

/** Match intensity never falls within a match; phrase lists cycle independently per seat/kind/tier. */
export function phraseLevel(g:Pick<Game,'scores'>):1|2|3{const score=Math.max(...g.scores);return score>=70?3:score>=35?2:1;}
export function nextDialogue(g:Game,seat:number,kind:'slam'|'pass'){
 const level=phraseLevel(g),definition=gameCharacter(g,seat),configured=definition.dialogue.levels?.[String(level) as '1'|'2'|'3']?.[kind];
 const original=definition.dialogue[kind];
 const severity=(line:string)=>/mamag|coño tu madre|agüev|pendej/i.test(line)?3:/coño|gafo/i.test(line)?2:1;
 const fallback=original.filter(line=>severity(line)===level),lines=configured?.length?configured:fallback.length?fallback:original;
 const key=`${seat}:${kind}:${level}`,counters=g.dialogueCounters??={};const index=counters[key]??0;counters[key]=index+1;return lines[index%lines.length];
}
export function playAutomatic(g:Game,seat:number,id:string,side:Side){
 // Validate before consuming a phrase so rejected/duplicate requests cannot skip dialogue.
 if(!legal(g,seat).some(m=>m.id===id&&m.side===side))throw new Error('Esa jugada no es válida.');
 const text=nextDialogue(g,seat,'slam'),level=phraseLevel(g);play(g,seat,id,side,true,0);g.event.text=text;g.event.phraseLevel=level;
}
export function advanceForcedPasses(g:Game){for(let n=0;n<4&&g.phase==='playing'&&!legal(g,g.turn).length;n++)pass(g,g.turn);}
export function advanceAutomatic(g:Game){for(let n=0;n<56&&g.phase==='playing';n++){if(!legal(g,g.turn).length)pass(g,g.turn);else if(g.players[g.turn]?.bot)botMove(g);else break;}}
