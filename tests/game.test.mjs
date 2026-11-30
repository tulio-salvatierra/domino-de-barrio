import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import {moduleURL as loadTS} from './load-ts.mjs';
const profileURL=loadTS('../lib/personalities.ts');
const url=loadTS('../lib/game.ts');
const {deck,createGame,deal,legal,play,pass,botMove,view,dots,chicagoDay,recordRoomTransition}=await import(url);
const tile=(a,b)=>({id:`${Math.min(a,b)}-${Math.max(a,b)}`,a,b});
function game(){const g=createGame('A','a',1);g.players=g.players.map((p,i)=>p||{name:'P'+i,token:'p'+i,bot:true,ready:true});return g;}
function custom(hands){const g=game();g.phase='playing';g.hand=2;g.hands=hands;g.board=[tile(2,3)];return g;}
test('28 unique tiles, seven each, mandatory first double-six and counterclockwise turns',()=>{assert.equal(new Set(deck().map(t=>t.id)).size,28);for(const direction of [1,-1]){const g=game();g.direction=direction;deal(g,true,()=>.41);assert.equal(g.direction,-1);assert.deepEqual(g.hands.map(h=>h.length),[7,7,7,7]);assert.deepEqual(legal(g,g.turn).map(m=>m.id),['6-6']);const first=g.turn;play(g,first,'6-6','right');assert.equal(g.turn,(first+3)%4);assert.throws(()=>play(g,first,'0-0','right'));}});
test('placement, orientation and mandatory passing',()=>{const g=custom([[tile(3,5),tile(0,5)],[tile(1,1)],[tile(4,4)],[tile(6,6)]]);assert.throws(()=>pass(g,0));assert.throws(()=>play(g,0,'3-5','left'));play(g,0,'3-5','right');assert.equal(g.board.at(-1).b,5);pass(g,3);pass(g,2);pass(g,1);play(g,0,'0-5','right');assert.equal(g.board.at(-1).a,5);assert.equal(g.board.at(-1).b,0);assert.equal(g.scores[0],14);assert.equal(g.opener,0);});
test('left-only tile is legal, oriented correctly and prevents passing',()=>{const g=custom([[tile(0,2)],[tile(1,1)],[tile(4,4)],[tile(6,6)]]);assert.deepEqual(legal(g,0),[{id:'0-2',side:'left'}]);assert.throws(()=>pass(g,0));assert.throws(()=>play(g,0,'0-2','right'));play(g,0,'0-2','left');assert.equal(g.board[0].a,0);assert.equal(g.board[0].b,2);});
test('tile matching both ends exposes two choices and consumes one tile',()=>{for(const side of ['left','right']){const g=custom([[tile(2,3),tile(6,6)],[tile(1,1)],[tile(4,4)],[tile(5,5)]]);assert.deepEqual(legal(g,0).map(m=>m.side),['left','right']);play(g,0,'2-3',side);assert.equal(g.hands[0].length,1);assert.equal(g.board[0].b,g.board[1].a);}});
test('finishing slam gives 6 total aura and only opponent dots',()=>{const g=custom([[tile(3,5)],[tile(6,6)],[tile(4,4)],[tile(1,1)]]);play(g,0,'3-5','right',true,0);assert.deepEqual(g.aura,[6,0,0,0]);assert.deepEqual(g.scores,[14,0]);assert.equal(g.phase,'hand-end');});
test('earlier slam then ordinary finish gives 4, not 6 aura',()=>{const g=custom([[tile(3,5),tile(0,5)],[tile(1,1)],[tile(4,4)],[tile(6,6)]]);play(g,0,'3-5','right',true);pass(g,3);pass(g,2);pass(g,1);play(g,0,'0-5','right');assert.equal(g.aura[0],4);});
test('blocked team totals, losing dots, opening seat and winning aura',()=>{const g=custom([[tile(0,0)],[tile(6,6)],[tile(1,1)],[tile(4,4)]]);g.slammed[2]=true;g.aura[2]=1;for(let i=0;i<4;i++)pass(g,g.turn);assert.equal(g.winner,0);assert.equal(g.points,20);assert.equal(g.opener,0);assert.equal(g.aura[2],4);});
test('tied tranca awards zero, preserves opener, next deal has free opening',()=>{const g=custom([[tile(0,0)],[tile(1,1)],[tile(4,4)],[tile(1,5)]]);g.opener=2;for(let i=0;i<4;i++)pass(g,g.turn);assert.equal(g.winner,null);assert.deepEqual(g.scores,[0,0]);assert.equal(g.opener,2);deal(g,false,()=>.4);assert.equal(legal(g,2).length,7);});
test('tied winning partners open counterclockwise after old opener',()=>{for(const direction of [1,-1]){const g=custom([[tile(6,6)],[tile(1,1)],[tile(4,4)],[tile(0,2)]]);g.board=[tile(3,3)];g.direction=direction;g.opener=0;for(let i=0;i<4;i++)pass(g,g.turn);assert.equal(g.opener,3);}});
test('100 or more ends match and private projection hides hands/tokens',()=>{const g=custom([[tile(3,5)],[tile(6,6)],[tile(4,4)],[tile(1,1)]]);const v=view(g,0);assert.equal(v.handTiles.length,1);assert.equal(v.revealed,null);assert.ok(!('hands' in v));assert.ok(!('token' in v.players[1]));g.scores[0]=90;play(g,0,'3-5','right');assert.equal(g.phase,'match-end');assert.equal(g.scores[0],104);assert.ok(view(g,0).revealed);});
test('200 complete matches preserve tiles and chain, finish without hanging',()=>{for(let seed=1;seed<=200;seed++){let s=seed;const rng=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};const g=game();deal(g,true,rng);let turns=0;while(g.phase!=='match-end'){if(g.phase==='hand-end')deal(g,false,rng);else botMove(g);assert.equal(g.hands.flat().length+g.board.length,28);assert.equal(new Set([...g.hands.flat(),...g.board].map(t=>t.id)).size,28);for(let i=1;i<g.board.length;i++)assert.equal(g.board[i-1].b,g.board[i].a);assert.ok(++turns<2000);}assert.ok(g.scores.some(n=>n>=100));}});
// Exercise the real API logic with a SQLite-backed D1 adapter, including CAS races.
import {DatabaseSync} from 'node:sqlite';
const sqlite=new DatabaseSync(':memory:');sqlite.exec(readFileSync(new URL('../drizzle/0000_brown_slayback.sql',import.meta.url),'utf8'));sqlite.exec(readFileSync(new URL('../drizzle/0001_sharp_barracuda.sql',import.meta.url),'utf8'));
globalThis.__env={DB:{prepare(sql){let args=[];return{bind(...a){args=a;return this;},async first(){return sqlite.prepare(sql).get(...args)||null;},async all(){return {results:sqlite.prepare(sql).all(...args)};},async run(){const r=sqlite.prepare(sql).run(...args);return{meta:{changes:Number(r.changes)}};}};}}};
const source=readFileSync(new URL('../lib/rooms.ts',import.meta.url),'utf8').replace("import { env } from 'cloudflare:workers';","const env=globalThis.__env;").replace("from './game'",`from '${url}'`).replace("from './personalities'",`from '${profileURL}'`);
const apiJS=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {createRoom,roomRequest}=await import('data:text/javascript;base64,'+Buffer.from(apiJS).toString('base64'));
const req=(data,token='',method='POST')=>new Request('https://domino.test/api/rooms',{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(method==='POST'?{body:JSON.stringify(data)}:{})});
test('four human room, seat selection, readiness, hidden hands, stale moves and reconnect',async()=>{const created=await createRoom(req({name:'Host',direction:-1}));assert.equal(created.status,201);const c=await created.json(),players=[c];for(let i=1;i<4;i++){const r=await roomRequest(req({action:'join',name:'Human '+i}),c.code);assert.equal(r.status,200);const joined=await r.json();players[joined.game.seat]=joined;}assert.equal((await roomRequest(req({action:'join',name:'Extra'}),c.code)).status,400);assert.equal((await roomRequest(req({},'', 'GET'),c.code)).status,401);
 let v=await(await roomRequest(req({},c.token,'GET'),c.code)).json();for(let i=1;i<4;i++){const r=await roomRequest(req({action:'ready',revision:v.revision},players[i].token),c.code);assert.equal(r.status,200);v=await r.json();}
 let r=await roomRequest(req({action:'start',revision:v.revision},c.token),c.code);assert.equal(r.status,200);v=await r.json();for(let i=0;i<4;i++){const own=await(await roomRequest(req({},players[i].token,'GET'),c.code)).json();assert.equal(own.handTiles.length,7);assert.equal(own.revealed,null);assert.ok(!('hands'in own));assert.ok(!('token'in own.players[i]));}
 const current=await(await roomRequest(req({},players[v.turn].token,'GET'),c.code)).json();const input={action:'play',revision:current.revision,id:'6-6',side:'right',slam:true,phrase:0};const results=await Promise.all([roomRequest(req(input,players[v.turn].token),c.code),roomRequest(req(input,players[v.turn].token),c.code)]);assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);const resumed=await(await roomRequest(req({},c.token,'GET'),c.code)).json();assert.equal(resumed.board.length,1);assert.equal(resumed.aura[current.turn],1);
 let moves=0;v=resumed;while(v.phase!=='match-end'){const actor=v.phase==='hand-end'?0:v.turn,token=players[actor].token;const own=await(await roomRequest(req({},token,'GET'),c.code)).json();const data=own.phase==='hand-end'?{action:'next',revision:own.revision}:own.moves.length?{action:'play',revision:own.revision,...own.moves[0],slam:false,phrase:0}:{action:'pass',revision:own.revision};const reply=await roomRequest(req(data,token),c.code);assert.equal(reply.status,200);v=await reply.json();assert.ok(++moves<1500);}assert.ok(v.scores.some(n=>n>=100));});

test('repeated slams escalate without awarding duplicate aura or a finisher bonus',()=>{const g=custom([[tile(3,5),tile(0,5),tile(0,6)],[tile(1,1)],[tile(4,4)],[tile(1,4)]]);g.players[0].character=3;for(const [i,id] of ['3-5','0-5','0-6'].entries()){play(g,0,id,'right',true,0);assert.equal(g.event.auraTier,i+1);assert.equal(g.event.auraAwarded,i===0);assert.match(g.event.text,/decreto/);if(i<2){assert.equal(g.aura[0],1);pass(g,3);pass(g,2);pass(g,1);}}assert.equal(g.aura[0],4);assert.equal(g.slamCounts[0],3);deal(g);assert.equal(g.slamCounts[0],3);assert.equal(g.slammed[0],false);});

test('duo room reserves opposite partner, fixes bot opponents, and reconnects safely',async()=>{
 const c=await(await createRoom(req({name:'Host',mode:'duo',character:3}))).json();assert.equal(c.game.roomMode,'duo');assert.equal(c.game.players[1].bot,true);assert.equal(c.game.players[3].bot,true);assert.equal(c.game.players[2],null);
 assert.equal((await roomRequest(req({action:'start',revision:0},c.token),c.code)).status,400);
 assert.equal((await roomRequest(req({action:'join',name:'Intruder',role:'rivals'}),c.code)).status,400);
 const j=await(await roomRequest(req({action:'join',name:'Partner',role:'partner',character:1}),c.code)).json();assert.equal(j.game.seat,2);assert.equal(j.game.players[2].character,1);
 assert.equal((await roomRequest(req({action:'join',name:'Extra'}),c.code)).status,400);
 assert.equal((await roomRequest(req({action:'seat',seat:1,revision:j.game.revision},j.token),c.code)).status,400);
 const resumed=await(await roomRequest(req({action:'join',name:'Partner',role:'partner'},j.token),c.code)).json();assert.equal(resumed.token,j.token);assert.equal(resumed.game.seat,2);
 const ready=await(await roomRequest(req({action:'ready',revision:resumed.game.revision},j.token),c.code)).json();const started=await roomRequest(req({action:'start',revision:ready.revision},c.token),c.code);assert.equal(started.status,200);assert.equal((await started.json()).phase,'playing');
 const partner=await(await roomRequest(req({},j.token,'GET'),c.code)).json();assert.equal(partner.handTiles.length,7);assert.equal(partner.revealed,null);assert.ok(!JSON.stringify(partner).includes(c.token));
});
test('four-person role invitations fill correct teams and reject duplicate partners',async()=>{
 const c=await(await createRoom(req({name:'Host',mode:'four'}))).json();
 const r=await(await roomRequest(req({action:'join',name:'Rival A',role:'rivals'}),c.code)).json();assert.equal(r.game.seat,1);
 const p=await(await roomRequest(req({action:'join',name:'Partner',role:'partner'}),c.code)).json();assert.equal(p.game.seat,2);
 assert.equal((await roomRequest(req({action:'join',name:'Extra partner',role:'partner'}),c.code)).status,400);
 const r2=await(await roomRequest(req({action:'join',name:'Rival B',role:'rivals'}),c.code)).json();assert.equal(r2.game.seat,3);assert.ok(r2.game.players.every(x=>x&&!x.bot));
 assert.equal((await roomRequest(req({action:'bots',revision:r2.game.revision},c.token),c.code)).status,400);
 assert.equal((await roomRequest(req({action:'start',revision:r2.game.revision},c.token),c.code)).status,400);
 let v=r2.game;for(const person of [r,p,r2])v=await(await roomRequest(req({action:'ready',revision:v.revision},person.token),c.code)).json();
 const start=await roomRequest(req({action:'start',revision:v.revision},c.token),c.code);assert.equal(start.status,200);assert.equal((await start.json()).phase,'playing');
});

test('Chicago dates and persisted lifecycle counters survive rematches without leaking to players',()=>{
 const before=Date.parse('2026-10-17T04:59:00Z'),after=Date.parse('2026-10-17T05:01:00Z');assert.equal(chicagoDay(before),'2026-10-16');assert.equal(chicagoDay(after),'2026-10-17');
 const g=game();g.phase='playing';recordRoomTransition(g,'lobby',before);g.phase='hand-end';recordRoomTransition(g,'playing',before);assert.equal(g.telemetry.completedByDay['2026-10-16'],undefined);g.phase='match-end';recordRoomTransition(g,'playing',before);recordRoomTransition(g,'match-end',before);assert.equal(g.telemetry.completedByDay['2026-10-16'],1);g.phase='playing';recordRoomTransition(g,'match-end',after);assert.equal(g.telemetry.startedByDay['2026-10-17'],1);assert.ok(!('telemetry' in view(g,0)));
});
const moduleURL=(source)=>'data:text/javascript;base64,'+Buffer.from(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText).toString('base64');
const dashboardURL=moduleURL(readFileSync(new URL('../lib/dashboard.ts',import.meta.url),'utf8').replace("import {env} from 'cloudflare:workers';","const env=globalThis.__env;").replace("from './game'",`from '${url}'`));
const {dashboardStats}=await import(dashboardURL);
const accessURL=moduleURL(readFileSync(new URL('../lib/admin-access.ts',import.meta.url),'utf8'));
const adminURL=moduleURL(readFileSync(new URL('../app/api/admin/stats/route.ts',import.meta.url),'utf8').replace("import {getChatGPTUser} from '../../../chatgpt-auth';","const getChatGPTUser=async()=>globalThis.__adminUser;").replace("from '../../../../lib/admin-access'",`from '${accessURL}'`).replace("from '../../../../lib/dashboard'",`from '${dashboardURL}'`));
const {GET:adminGET}=await import(adminURL);
test('private dashboard rejects guests and other accounts, including room players',async()=>{
 globalThis.__adminUser=null;assert.equal((await adminGET()).status,401);globalThis.__adminUser={userId:'guest',email:'other@example.com'};const denied=await adminGET();assert.equal(denied.status,403);assert.ok(!JSON.stringify(await denied.json()).includes('players'));globalThis.__adminUser={userId:'',email:'salvacorp@gmail.com'};assert.equal((await adminGET()).status,403);
});
test('dashboard excludes stale connections and bots, counts daily completions and exposes no hands or tokens',async()=>{
 sqlite.exec('DELETE FROM domino_presence; DELETE FROM domino_rooms;');const now=Date.parse('2026-10-16T20:00:00Z'),day=chicagoDay(now);
 for(const [code,phase,ages,completed] of [['LIVE001','playing',[0,10000],0],['WAIT001','lobby',[12000],0],['DONE001','match-end',[20000],2],['STALE01','playing',[46000],1]]){
  const g=game();g.phase=phase;g.hands=[[tile(6,6)],[],[],[]];g.telemetry={createdAt:now,startedByDay:{[day]:1},completedByDay:{[day]:completed,'2026-10-15':9}};g.players[2].bot=false;
  sqlite.prepare('INSERT INTO domino_rooms (code,state,revision,updated_at) VALUES (?,?,0,?)').run(code,JSON.stringify(g),now);
  ages.forEach((age,i)=>sqlite.prepare('INSERT INTO domino_presence (id,room_code,seat,last_seen) VALUES (?,?,?,?)').run(code+':'+i*2,code,i*2,now-age));
 }
 const result=await dashboardStats(now);assert.equal(result.onlinePlayers,4);assert.equal(result.activeTables,2);assert.equal(result.completedToday,3);assert.equal(result.startedToday,4);assert.equal(result.tables.length,3);assert.ok(!JSON.stringify(result).includes('token'));assert.ok(!JSON.stringify(result).includes('hands'));assert.ok(!JSON.stringify(result).includes('6-6'));assert.equal(result.tables.find(t=>t.code==='LIVE001').players.filter(p=>p.online).length,2);
 globalThis.__adminUser={userId:'verified-owner',email:'salvacorp@gmail.com'};const authorized=await adminGET();assert.equal(authorized.status,200);assert.match(authorized.headers.get('Cache-Control'),/no-store/);
});

const noticesURL=moduleURL(readFileSync(new URL('../lib/table-notifications.ts',import.meta.url),'utf8'));
const {tableNotices,tableStatus,tableReady}=await import(noticesURL);
test('table notifications follow shared snapshots without repeats on identical or stale polls',()=>{
 const g=createGame('Host','host');g.roomMode='duo';g.players[1]={name:'Bot A',token:'b1',bot:true,ready:true};g.players[3]={name:'Bot B',token:'b3',bot:true,ready:true};const initial=view(g,0,0);
 assert.match(tableNotices(null,initial)[0].title,/abierta/);assert.equal(tableStatus(initial).label,'ESPERANDO PANAS');assert.deepEqual(tableNotices(initial,initial),[]);
 g.players[2]={name:'Pana',token:'partner',bot:false,ready:false};const joined=view(g,0,1);assert.equal(tableNotices(initial,joined).length,1);assert.match(tableNotices(initial,joined)[0].title,/Pana se unió/);assert.match(tableNotices(initial,joined)[0].detail,/pareja/);assert.equal(tableStatus(joined).label,'PREPARANDO LA MESA');
 g.players[2].ready=true;const ready=view(g,0,2);assert.equal(tableReady(ready),true);assert.ok(tableNotices(joined,ready).some(t=>t.title==='¡Todos listos!'));assert.equal(tableNotices(ready,ready).length,0);assert.deepEqual(tableNotices(ready,joined),[]);
 g.players[2].ready=false;const unready=view(g,0,3);assert.ok(tableNotices(ready,unready).some(t=>t.title==='Esperando confirmación'));g.players[2].ready=true;deal(g,true,()=>.3);const started=view(g,0,4);assert.ok(tableNotices(unready,started).some(t=>t.title==='¡Arrancó la partida!'));
 g.phase='closed';const closed=view(g,0,5);assert.equal(tableNotices(started,closed).filter(t=>t.title==='Mesa cerrada').length,1);assert.equal(tableStatus(closed).label,'MESA CERRADA');assert.deepEqual(tableNotices(closed,closed),[]);
});
test('only host can close a table; closure is shared, stops play and rejects new joins',async()=>{
 const c=await(await createRoom(req({name:'Host',mode:'duo'}))).json();const p=await(await roomRequest(req({action:'join',name:'Partner',role:'partner'}),c.code)).json();
 assert.equal((await roomRequest(req({action:'close',revision:p.game.revision},p.token),c.code)).status,400);
 let v=await(await roomRequest(req({action:'ready',revision:p.game.revision},p.token),c.code)).json();v=await(await roomRequest(req({action:'start',revision:v.revision},c.token),c.code)).json();const completions=JSON.parse(sqlite.prepare('SELECT state FROM domino_rooms WHERE code=?').get(c.code).state).telemetry.completedByDay;
 const response=await roomRequest(req({action:'close',revision:v.revision},c.token),c.code);assert.equal(response.status,200);const closed=await response.json();assert.equal(closed.phase,'closed');assert.deepEqual(closed.handTiles,[]);assert.deepEqual(closed.moves,[]);assert.equal(closed.revealed,null);
 const seen=await(await roomRequest(req({},p.token,'GET'),c.code)).json();assert.equal(seen.phase,'closed');assert.equal((await roomRequest(req({action:'join',name:'Late guest'}),c.code)).status,400);
 assert.equal((await roomRequest(req({action:'ready',revision:closed.revision},p.token),c.code)).status,400);assert.equal((await roomRequest(req({action:'next',revision:closed.revision},c.token),c.code)).status,400);
 assert.deepEqual(JSON.parse(sqlite.prepare('SELECT state FROM domino_rooms WHERE code=?').get(c.code).state).telemetry.completedByDay,completions);
 const stats=await dashboardStats();assert.ok(stats.tables.some(t=>t.code===c.code&&t.phase==='closed'));assert.equal(stats.activeTables,0);
});

test('CB-002 legacy JSON rooms preserve missing fields, seat movement, rejoin and privacy',async()=>{
 const c=await(await createRoom(req({name:'Legacy',character:3}))).json();
 let stored=JSON.parse(sqlite.prepare('SELECT state FROM domino_rooms WHERE code=?').get(c.code).state);delete stored.players[0].character;
 sqlite.prepare('UPDATE domino_rooms SET state=? WHERE code=?').run(JSON.stringify(stored),c.code);
 let v=await(await roomRequest(req({},c.token,'GET'),c.code)).json();assert.equal(v.players[0].character,0);
 v=await(await roomRequest(req({action:'seat',seat:2,revision:v.revision},c.token),c.code)).json();assert.equal(v.seat,2);assert.equal(v.players[2].character,2);
 const resumed=await(await roomRequest(req({action:'join',name:'Replacement',character:1},c.token),c.code)).json();assert.equal(resumed.token,c.token);assert.equal(resumed.game.players[2].name,'Legacy');assert.equal(resumed.game.players[2].character,2);
 v=await(await roomRequest(req({action:'bots',revision:resumed.game.revision},c.token),c.code)).json();for(const i of [0,1,3]){assert.equal(v.players[i].character,i);assert.equal(v.players[i].name,['El Showman','La Jefa','El Vocero','El Mandamás'][i]);}
 assert.ok(!JSON.stringify(v).includes(c.token));assert.ok(!('hands'in v));assert.ok(!('telemetry'in v));
});
test('CB-002 explicit character survives seat movement and authenticated rejoin',async()=>{
 const c=await(await createRoom(req({name:'Host',character:3}))).json();let v=await(await roomRequest(req({action:'seat',seat:1,revision:0},c.token),c.code)).json();assert.equal(v.players[1].character,3);
 const r=await(await roomRequest(req({action:'join',name:'Other',character:0},c.token),c.code)).json();assert.equal(r.game.players[1].character,3);assert.equal(r.game.seat,1);
 const duo=await(await createRoom(req({name:'Duo',mode:'duo',character:'unknown'}))).json();assert.equal(duo.game.players[0].character,0);for(const i of [1,3])assert.equal(duo.game.players[i].character,i);
});

test('server bots progress without host requests, absent host turn recovers and credentials stay valid',async()=>{
 const c=await(await createRoom(req({name:'Host',mode:'duo'}))).json(),j=await(await roomRequest(req({action:'join',name:'Partner',role:'partner'}),c.code)).json();let v=await(await roomRequest(req({action:'ready',revision:j.game.revision},j.token),c.code)).json();v=await(await roomRequest(req({action:'start',revision:v.revision},c.token),c.code)).json();assert.ok(v.phase!=='playing'||!v.players[v.turn].bot);
 // Persist a known host turn; only the partner makes subsequent requests.
 const row=sqlite.prepare('SELECT * FROM domino_rooms WHERE code=?').get(c.code),g=JSON.parse(row.state);g.phase='playing';g.hand=2;g.turn=0;g.board=[tile(2,3)];g.hands=[[tile(3,5),tile(0,0)],[tile(5,6)],[tile(6,6),tile(1,1)],[tile(1,5)]];const old=Date.now()-61000;
 sqlite.prepare('UPDATE domino_rooms SET state=?,updated_at=? WHERE code=?').run(JSON.stringify(g),old,c.code);sqlite.prepare('UPDATE domino_presence SET last_seen=? WHERE id=?').run(old,c.code+':0');
 const responses=await Promise.all([roomRequest(req({},j.token,'GET'),c.code),roomRequest(req({},j.token,'GET'),c.code)]);assert.equal(responses.filter(r=>r.status===200).length,1);assert.equal(responses.filter(r=>r.status===409).length,1);
 const back=await(await roomRequest(req({},c.token,'GET'),c.code)).json();assert.equal(back.seat,0);assert.equal(back.players[0].bot,false);assert.ok(back.phase!=='playing'||!back.players[back.turn].bot);assert.equal(back.revision,row.revision+1);assert.ok(!JSON.stringify(back).includes(j.token));
});
test('non-host can continue hand and rematch while independent tables remain unchanged',async()=>{
 const first=await(await createRoom(req({name:'A',mode:'duo'}))).json(),second=await(await createRoom(req({name:'B'}))).json(),j=await(await roomRequest(req({action:'join',name:'P',role:'partner'}),first.code)).json();const untouched=sqlite.prepare('SELECT state,revision FROM domino_rooms WHERE code=?').get(second.code);
 let row=sqlite.prepare('SELECT * FROM domino_rooms WHERE code=?').get(first.code),g=JSON.parse(row.state);g.phase='hand-end';g.players[2].ready=true;sqlite.prepare('UPDATE domino_rooms SET state=? WHERE code=?').run(JSON.stringify(g),first.code);
 let reply=await roomRequest(req({action:'next',revision:row.revision},j.token),first.code);assert.equal(reply.status,200);let v=await reply.json();assert.ok(v.phase!=='playing'||!v.players[v.turn].bot);
 row=sqlite.prepare('SELECT * FROM domino_rooms WHERE code=?').get(first.code);g=JSON.parse(row.state);g.phase='match-end';g.scores=[100,20];sqlite.prepare('UPDATE domino_rooms SET state=? WHERE code=?').run(JSON.stringify(g),first.code);reply=await roomRequest(req({action:'rematch',revision:row.revision},j.token),first.code);assert.equal(reply.status,200);v=await reply.json();assert.deepEqual(v.scores,[0,0]);assert.deepEqual(sqlite.prepare('SELECT state,revision FROM domino_rooms WHERE code=?').get(second.code),untouched);
});
test('lobby host transfers only after absence; active host is preserved',async()=>{const c=await(await createRoom(req({name:'Host',mode:'duo'}))).json(),j=await(await roomRequest(req({action:'join',name:'Partner',role:'partner'}),c.code)).json();let v=await(await roomRequest(req({},j.token,'GET'),c.code)).json();assert.equal(v.host,0);const old=Date.now()-61000;sqlite.prepare('UPDATE domino_presence SET last_seen=? WHERE id=?').run(old,c.code+':0');v=await(await roomRequest(req({},j.token,'GET'),c.code)).json();assert.equal(v.host,2);assert.equal(v.players[0].name,'Host');assert.equal((await roomRequest(req({},c.token,'GET'),c.code)).status,200);});
test('room API enforces both ends and rejects passing with a left-only tile',async()=>{const c=await(await createRoom(req({name:'Left'}))).json();const row=sqlite.prepare('SELECT * FROM domino_rooms WHERE code=?').get(c.code),g=JSON.parse(row.state);g.players=g.players.map((p,i)=>p??{name:'Human'+i,token:'left-human-'+i,bot:false,ready:true});g.phase='playing';g.hand=2;g.turn=0;g.board=[tile(2,3)];g.hands=[[tile(0,2),tile(5,5)],[tile(1,1)],[tile(4,4)],[tile(0,6)]];sqlite.prepare('UPDATE domino_rooms SET state=? WHERE code=?').run(JSON.stringify(g),c.code);
 assert.equal((await roomRequest(req({action:'pass',revision:row.revision},c.token),c.code)).status,400);assert.equal((await roomRequest(req({action:'play',revision:row.revision,id:'0-2',side:'right',slam:false,phrase:0},c.token),c.code)).status,400);assert.equal((await roomRequest(req({action:'play',revision:row.revision,id:'0-2',side:'up',slam:false,phrase:0},c.token),c.code)).status,400);const reply=await roomRequest(req({action:'play',revision:row.revision,id:'0-2',side:'left',slam:true,phrase:0},c.token),c.code);assert.equal(reply.status,200);const v=await reply.json();assert.deepEqual(v.board.map(t=>[t.a,t.b]),[[0,2],[2,3]]);assert.ok(v.events.some(e=>e.tileId==='0-2'));assert.equal(v.handTiles.length,1);assert.equal(v.revealed,null);
});
test('client supplied revision pins cannot override authoritative room selection',async()=>{
 const future=[{id:'showman',revision:999},{id:'jefa',revision:999},{id:'vocero',revision:999},{id:'mandamas',revision:999}];
 const c=await(await createRoom(req({name:'Pins',character:0,characterRevisions:future}))).json();
 let response=await roomRequest(req({action:'bots',revision:0,characterRevisions:future},c.token),c.code);assert.equal(response.status,200);const lobby=await response.json();
 response=await roomRequest(req({action:'start',revision:lobby.revision,characterRevisions:future},c.token),c.code);assert.equal(response.status,200);const started=await response.json();
 assert.deepEqual(started.characterRevisions.map(r=>r.revision),[1,1,1,1]);
 const peer=await(await roomRequest(req({},c.token,'GET'),c.code)).json();assert.deepEqual(peer.characterRevisions,started.characterRevisions);assert.ok(!JSON.stringify(peer).includes(c.token));
});

test('server refuses unknown persisted character pins before reading or committing room actions',async()=>{
 const c=await(await createRoom(req({name:'Future room',character:0}))).json();
 const row=sqlite.prepare('SELECT * FROM domino_rooms WHERE code=?').get(c.code),g=JSON.parse(row.state);
 g.characterRevisions=['showman','jefa','vocero','mandamas'].map(id=>({id,revision:id==='showman'?2:1}));
 sqlite.prepare('UPDATE domino_rooms SET state=? WHERE code=?').run(JSON.stringify(g),c.code);
 sqlite.prepare('UPDATE domino_presence SET last_seen=0 WHERE room_code=?').run(c.code);
 const before=sqlite.prepare('SELECT * FROM domino_rooms WHERE code=?').get(c.code),presence=sqlite.prepare('SELECT * FROM domino_presence WHERE room_code=?').all(c.code);
 assert.equal((await roomRequest(req({},'', 'GET'),c.code)).status,401);
 assert.equal((await roomRequest(req({action:'close',revision:0}),c.code)).status,401);
 for(const [data,method] of [[{},'GET'],[{action:'close',revision:0},'POST'],[{action:'ready',revision:0},'POST'],[{action:'join',name:'Returning'},'POST']]){
  const response=await roomRequest(req(data,c.token,method),c.code);assert.equal(response.status,409);const failure=await response.json();assert.equal(failure.errorCode,'CHARACTER_REVISION_INCOMPATIBLE');assert.match(failure.error,/asiento sigue reservado/);
  assert.deepEqual(sqlite.prepare('SELECT * FROM domino_rooms WHERE code=?').get(c.code),before);
  assert.deepEqual(sqlite.prepare('SELECT * FROM domino_presence WHERE room_code=?').all(c.code),presence);
 }
});
