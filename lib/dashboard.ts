import {env} from 'cloudflare:workers';
import {chicagoDay,type Game} from './game';
export const ONLINE_WINDOW_MS=45000;
export type DashboardStats={generatedAt:number;day:string;onlinePlayers:number;activeTables:number;completedToday:number;startedToday:number;tables:{code:string;phase:string;mode:string;hand:number;scores:number[];lastSeen:number;players:{name:string;bot:boolean;online:boolean}[]}[]};
export async function dashboardStats(now=Date.now()):Promise<DashboardStats>{
 if(!env.DB)throw new Error('Database unavailable.');const db=env.DB,cutoff=now-ONLINE_WINDOW_MS,day=chicagoDay(now);
 const [counts,finished,rows]=await Promise.all([
  db.prepare(`SELECT COUNT(*) AS players,COUNT(DISTINCT CASE WHEN json_extract(r.state,'$.phase') NOT IN ('match-end','closed') THEN p.room_code END) AS tables FROM domino_presence p JOIN domino_rooms r ON r.code=p.room_code WHERE p.last_seen>=?`).bind(cutoff).first<{players:number;tables:number}>(),
  db.prepare(`SELECT COALESCE(SUM(json_extract(state,?)),0) AS completed,COALESCE(SUM(json_extract(state,?)),0) AS started FROM domino_rooms`).bind(`$.telemetry.completedByDay."${day}"`,`$.telemetry.startedByDay."${day}"`).first<{completed:number;started:number}>(),
  db.prepare(`SELECT r.code,r.state,MAX(p.last_seen) AS last_seen,GROUP_CONCAT(p.seat) AS online_seats FROM domino_presence p JOIN domino_rooms r ON r.code=p.room_code WHERE p.last_seen>=? GROUP BY r.code ORDER BY last_seen DESC LIMIT 100`).bind(cutoff).all<{code:string;state:string;last_seen:number;online_seats:string}>()
 ]);
 return {generatedAt:now,day,onlinePlayers:counts?.players||0,activeTables:counts?.tables||0,completedToday:finished?.completed||0,startedToday:finished?.started||0,tables:rows.results.map(r=>{const g:Game=JSON.parse(r.state),online=new Set(r.online_seats.split(',').map(Number));return {code:r.code,phase:g.phase,mode:g.roomMode||'legacy',hand:g.hand,scores:g.scores,lastSeen:r.last_seen,players:g.players.map((p,i)=>({name:p?.name||'Libre',bot:!!p?.bot,online:!!p&&!p.bot&&online.has(i)}))};})};
}
