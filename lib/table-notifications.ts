import type {View} from './game';
export type TableNotice={kind:'info'|'success'|'warning';title:string;detail:string};
export function tableReady(g:View){return g.phase==='lobby'&&g.players.every(p=>p?.ready);}
/** Compare authoritative snapshots; repeated polls do not repeat notifications. */
export function tableNotices(before:View|null,after:View):TableNotice[]{
 if(before&&after.revision<before.revision)return [];
 const out:TableNotice[]=[];
 if(!before){out.push(after.phase==='closed'?{kind:'warning',title:'Mesa cerrada',detail:'El anfitrión cerró esta mesa.'}:after.phase==='lobby'?{kind:'info',title:after.seat===after.host?'¡Mesa abierta!':'¡Ya estás en la mesa!',detail:after.seat===after.host?'Comparte la invitación y espera a tus panas.':'Tu asiento está reservado. Marca ESTOY LISTO.'}:{kind:'success',title:'Mesa sincronizada',detail:'Ya tienes el estado actual de la partida.'});}
 else{
  after.players.forEach((p,i)=>{const old=before.players[i];if(p&&(!old||old.name!==p.name||old.bot!==p.bot))out.push({kind:'info',title:p.bot?'Bot en la mesa':`${p.name} se unió`,detail:i===after.seat?'Este es tu asiento.':i%2===after.seat%2?'Tu pareja está enfrente.':'Juega en el equipo rival.'});else if(p&&!p.bot&&old&&p.ready!==old.ready&&after.phase==='lobby')out.push({kind:p.ready?'success':'warning',title:`${p.name} ${p.ready?'está listo':'aún no está listo'}`,detail:p.ready?'La mesa se está preparando.':'Esperando que vuelva a confirmar.'});});
  if(before.phase!==after.phase){if(after.phase==='playing')out.push({kind:'success',title:before.phase==='lobby'?'¡Arrancó la partida!':before.phase==='match-end'?'¡Va la revancha!':'¡Nueva mano!',detail:`${after.players[after.turn]?.name||'Un pana'} tiene la salida. Turnos siempre en sentido antihorario.`});if(after.phase==='closed')out.push({kind:'warning',title:'Mesa cerrada',detail:'El anfitrión terminó la sesión para todos.'});if(after.phase==='hand-end')out.push({kind:'info',title:'Mano terminada',detail:'Cualquier jugador puede repartir la siguiente mano.'});if(after.phase==='match-end')out.push({kind:'success',title:'¡Partida terminada!',detail:after.result});}
 }
 if(tableReady(after)&&(!before||!tableReady(before)))out.push({kind:'success',title:'¡Todos listos!',detail:after.seat===after.host?'Ya puedes pulsar ¡A JUGAR!':'Esperando que el anfitrión dé la salida.'});
 if(before&&tableReady(before)&&!tableReady(after)&&after.phase==='lobby')out.push({kind:'warning',title:'Esperando confirmación',detail:'Alguien aún no está listo. La partida no ha comenzado.'});
 return out;
}
export function tableStatus(g:View){
 if(g.phase==='closed')return {label:'MESA CERRADA',detail:'El anfitrión cerró la mesa. Puedes abrir una nueva.',ready:false};
 if(g.phase==='lobby'){const occupied=g.players.filter(Boolean).length,ready=g.players.filter(p=>p?.ready).length;return tableReady(g)?{label:'TODOS LISTOS · 4/4',detail:g.seat===g.host?'Pulsa ¡A JUGAR! para empezar juntos.':'Esperando que el anfitrión pulse ¡A JUGAR!.',ready:true}:{label:occupied<4?'ESPERANDO PANAS':'PREPARANDO LA MESA',detail:`${occupied}/4 asientos ocupados · ${ready}/4 listos. ${g.players[g.seat]?.ready?'Esperando al resto.':'Marca ESTOY LISTO cuando quieras empezar.'}`,ready:false};}
 return {label:g.phase==='playing'?'PARTIDA EN CURSO':g.phase==='hand-end'?'ENTRE MANOS':'PARTIDA TERMINADA',detail:g.phase==='playing'?`Turno de ${g.players[g.turn]?.name||'un pana'}.`:g.phase==='hand-end'?(g.seat===g.host?'Puedes repartir o cerrar la mesa.':'Puedes repartir la siguiente mano.'):(g.seat===g.host?'Puedes iniciar la revancha o cerrar la mesa.':'Puedes iniciar la revancha.'),ready:true};
}
