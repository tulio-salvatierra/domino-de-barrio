import {characterId,personality} from './personalities';
import { env } from 'cloudflare:workers';
import { createGame, assertGameRevisions, deal, playAutomatic, pass, botMove, advanceAutomatic, legal, view, say, recordRoomTransition, type Game } from './game';
type Row={code:string;state:string;revision:number;updated_at:number};
const incompatibleRoom=()=>json({errorCode:'CHARACTER_REVISION_INCOMPATIBLE',error:'La mesa necesita una actualización para continuar. Tu asiento sigue reservado. Intenta de nuevo en unos minutos.'},409);
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
function tokenFrom(request:Request) { return request.headers.get('Authorization')?.replace(/^Bearer /,'')||''; }
function db() {if(!env.DB) throw new Error('La mesa no está disponible.');return env.DB;}
function nickname(v:unknown) {if(typeof v!=='string'||!v.trim()||v.trim().length>20)throw new Error('Escribe un nombre de 1 a 20 caracteres.');return v.trim();}
async function body(request:Request) {if(Number(request.headers.get('content-length'))>4096)throw new Error('Solicitud demasiado grande.');const text=await request.text();if(text.length>4096)throw new Error('Solicitud demasiado grande.');return JSON.parse(text);}
function checkOrigin(request:Request) {const o=request.headers.get('origin');if(o&&o!==new URL(request.url).origin) throw new Error('Origen no permitido.');}
async function heartbeat(code:string,seat:number){const now=Date.now();try{await db().prepare('INSERT INTO domino_presence (id,room_code,seat,last_seen) VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET last_seen=excluded.last_seen WHERE domino_presence.last_seen < ?').bind(code+':'+seat,code,seat,now,now-15000).run();}catch{console.error('Presence heartbeat unavailable.');}}
export async function createRoom(request:Request) {
 try {
  checkOrigin(request);const b=await body(request);const token=crypto.randomUUID();const g=createGame(nickname(b.name),token);g.players[0]!.character=characterId(b.character);
  if(b.mode!==undefined&&b.mode!=='duo'&&b.mode!=='four')throw new Error('Modo de mesa inválido.');
  g.roomMode=b.mode;g.telemetry={createdAt:Date.now(),startedByDay:{},completedByDay:{}};
  if(g.roomMode==='duo')for(const i of [1,3])g.players[i]={name:personality(i).name,character:i,token:crypto.randomUUID(),bot:true,ready:true};
  for(let tries=0;tries<5;tries++) {
   const u=new Uint32Array(1);crypto.getRandomValues(u);const code=u[0].toString(36).toUpperCase().padStart(7,'0');
   const result=await db().prepare('INSERT OR IGNORE INTO domino_rooms (code,state,revision,updated_at) VALUES (?,?,0,?)').bind(code,JSON.stringify(g),Date.now()).run();
   if(result.meta.changes){await heartbeat(code,0);return json({code,token,game:view(g,0)},201);}
  } throw new Error('No se pudo abrir la mesa. Intenta de nuevo.');
 }catch(e){return json({error:e instanceof Error?e.message:'Error de la mesa.'},400);}
}
export async function roomRequest(request:Request,code:string) {
 try {
  if(!/^[A-Z0-9]{7}$/.test(code))return json({error:'Código de mesa inválido.'},404);
  if(request.method!=='GET')checkOrigin(request);
  const row=await db().prepare('SELECT * FROM domino_rooms WHERE code=?').bind(code).first<Row>();
  if(!row)return json({error:'No encontramos esa mesa.'},404);
  const g:Game=JSON.parse(row.state),previousPhase=g.phase,token=tokenFrom(request);g.direction=-1;let seat=g.players.findIndex(p=>p?.token===token&&!p.bot);
  if(request.method==='GET') {
   if(seat<0)return json({error:'Entra a esta mesa primero.'},401);
   try{assertGameRevisions(g);}catch{return incompatibleRoom();}
   await heartbeat(code,seat);
   const now=Date.now();let advanced=false;
   if(g.phase==='playing'){
    const presence=await db().prepare('SELECT last_seen FROM domino_presence WHERE id=?').bind(code+':'+g.turn).first<{last_seen:number}>();
    if(g.players[g.turn]?.bot || !legal(g,g.turn).length || (g.turn!==seat&&now-row.updated_at>60000&&now-(presence?.last_seen??row.updated_at)>60000)){
     botMove(g);advanced=true;
     advanceAutomatic(g);
    }
   }
   if(g.host!==seat&&g.phase==='lobby'){
    const host=await db().prepare('SELECT last_seen FROM domino_presence WHERE id=?').bind(code+':'+g.host).first<{last_seen:number}>();
    if(now-(host?.last_seen??row.updated_at)>60000){g.host=seat;say(g,seat,'El anfitrión está ausente. La mesa continúa.');advanced=true;}
   }
   if(advanced){recordRoomTransition(g,previousPhase);const result=await db().prepare('UPDATE domino_rooms SET state=?,revision=revision+1,updated_at=? WHERE code=? AND revision=?').bind(JSON.stringify(g),now,code,row.revision).run();if(!result.meta.changes)return json({error:'Actualizando mesa…'},409);return json(view(g,seat,row.revision+1));}
   return json(view(g,seat,row.revision));
  }
  const b=await body(request);let newToken:string|undefined;
  if(seat<0&&b.action!=='join')return json({error:'Sesión de jugador inválida.'},401);
  try{assertGameRevisions(g);}catch{return incompatibleRoom();}
  if(g.phase==='closed'&&(b.action!=='join'||seat<0))throw new Error('El anfitrión cerró esta mesa. Abre una nueva.');
  if(b.action==='join') {
   if(seat<0){if(g.phase!=='lobby')throw new Error('Esta partida ya comenzó.');const partner=(g.host+2)%4;
    if(b.role!==undefined&&b.role!=='partner'&&b.role!=='rivals')throw new Error('Invitación inválida.');
    if(g.roomMode==='duo'&&b.role==='rivals')throw new Error('Los rivales de esta mesa son bots.');
    const candidates=g.roomMode==='duo'||b.role==='partner'?[partner]:b.role==='rivals'?[(g.host+1)%4,(g.host+3)%4]:[partner,(g.host+1)%4,(g.host+3)%4];
    seat=candidates.find(i=>!g.players[i])??-1;if(seat<0)throw new Error(b.role==='partner'?'El asiento de pareja ya está ocupado.':'No quedan asientos disponibles para esta invitación.');newToken=crypto.randomUUID();g.players[seat]={name:nickname(b.name),token:newToken,bot:false,ready:false,character:characterId(b.character,seat)};}
  } else {
   if(seat<0)return json({error:'Sesión de jugador inválida.'},401);
   if(!Number.isInteger(b.revision)||b.revision!==row.revision)return json({error:'La mesa cambió. Actualizando…'},409);
   if(b.action==='close'){if(seat!==g.host)throw new Error('Solo el anfitrión puede cerrar la mesa.');g.phase='closed';say(g,seat,'El anfitrión cerró la mesa.');}
   else if(b.action==='ready'){if(g.phase!=='lobby')throw new Error('La partida ya comenzó.');g.players[seat]!.ready=!g.players[seat]!.ready;}
   else if(b.action==='seat'){if(g.roomMode)throw new Error('Los asientos se asignan según tu invitación.');if(g.phase!=='lobby')throw new Error('La partida ya comenzó.');if(!Number.isInteger(b.seat)||b.seat<0||b.seat>3||g.players[b.seat])throw new Error('Ese asiento está ocupado.');g.players[b.seat]=g.players[seat];g.players[seat]=null;if(g.host===seat)g.host=b.seat;seat=b.seat;}
   else if(b.action==='bots'){if(g.roomMode)throw new Error('Este modo ya define quién juega con bots.');if(seat!==g.host||g.phase!=='lobby')throw new Error('Solo el anfitrión puede agregar bots.');g.players=g.players.map((p,i)=>p||{name:personality(i).name,character:i,token:crypto.randomUUID(),bot:true,ready:true});}
   else if(b.action==='start'){if(g.roomMode==='duo'&&g.players.filter(p=>p&&!p.bot).length!==2)throw new Error('Invita a tu pareja antes de empezar.');if(g.roomMode==='four'&&g.players.some(p=>p?.bot))throw new Error('Esta mesa es para cuatro personas.');if(seat!==g.host||g.phase!=='lobby'||g.players.some(p=>!p||!p.ready))throw new Error('Necesitamos cuatro jugadores listos.');deal(g,true);}
   else if(b.action==='play'){if(b.side!=='right'&&b.side!=='left')throw new Error('Jugada inválida.');playAutomatic(g,seat,b.id,b.side);}
   else if(b.action==='pass')pass(g,seat);
   else if(b.action==='bot'){if(g.phase!=='playing'||!g.players[g.turn]?.bot)throw new Error('No es turno del bot.');botMove(g);}
   else if(b.action==='next'){if(g.phase!=='hand-end')throw new Error('Solo el anfitrión puede repartir.');deal(g);}
   else if(b.action==='rematch'){if(g.phase!=='match-end')throw new Error('Solo el anfitrión puede reiniciar.');g.scores=[0,0];g.aura=[0,0,0,0];g.slamCounts=[0,0,0,0];g.hand=0;g.dialogueCounters={};g.events=[];deal(g,true);}
   else throw new Error('Acción desconocida.');
  }
  advanceAutomatic(g);
  recordRoomTransition(g,previousPhase);
  const changed=await db().prepare('UPDATE domino_rooms SET state=?,revision=revision+1,updated_at=? WHERE code=? AND revision=?').bind(JSON.stringify(g),Date.now(),code,row.revision).run();
  if(!changed.meta.changes)return json({error:'Otra jugada llegó primero. Actualizando…'},409);
  if(b.action==='seat')for(let i=0;i<4;i++)if(!g.players[i]||g.players[i]?.bot)await db().prepare('DELETE FROM domino_presence WHERE id=?').bind(code+':'+i).run();
  await heartbeat(code,seat);
  return json(b.action==='join'?{code,token:newToken||token,game:view(g,seat,row.revision+1)}:view(g,seat,row.revision+1));
 }catch(e){return json({error:e instanceof Error?e.message:'Error de la mesa.'},400);}
}
