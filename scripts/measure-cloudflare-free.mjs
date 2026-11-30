// Uses real local D1 metadata and production room handlers, with a virtual clock.
// No HTTP listener, remote database, credentials, uploads or cloud resources.
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {readFileSync,writeFileSync} from 'node:fs';
import ts from 'typescript';
import {moduleURL} from '../tests/load-ts.mjs';
const require=createRequire(import.meta.url),wranglerRequire=createRequire(require.resolve('wrangler/package.json'));
const {Miniflare}=await import(pathToFileURL(wranglerRequire.resolve('miniflare')));
const {roomPollDelay}=await import(moduleURL('../lib/room-polling.ts'));
const mf=new Miniflare({modules:true,script:'export default {fetch(){return new Response("local measurement")}}',d1Databases:{DB:'local-free-usage'},compatibilityDate:'2026-05-15'});
let totals,now=Date.UTC(2026,9,23),seed=123;
globalThis.__ddbUsageRandom=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
function reset(){totals={requests:0,queries:0,rowsRead:0,rowsWritten:0,maxQueriesPerRequest:0,maxResponseBytes:0,nodeCpuMs:[],statuses:{}};}
try{
 const db=await mf.getD1Database('DB');
 for(const f of ['0000_brown_slayback.sql','0001_sharp_barracuda.sql'])await db.exec(readFileSync(new URL('../drizzle/'+f,import.meta.url),'utf8').replace(/\n/g,' '));
 function wrap(statement){return {bind(...args){return wrap(statement.bind(...args));},async all(){const r=await statement.all();totals.queries++;totals.rowsRead+=r.meta.rows_read;totals.rowsWritten+=r.meta.rows_written;return r;},async first(){return (await this.all()).results[0]??null;},async run(){const r=await statement.run();totals.queries++;totals.rowsRead+=r.meta.rows_read;totals.rowsWritten+=r.meta.rows_written;return r;}};}
 globalThis.__ddbUsageEnv={DB:{prepare:sql=>wrap(db.prepare(sql))}};globalThis.__ddbUsageNow=()=>now;
 let source=readFileSync(new URL('../lib/rooms.ts',import.meta.url),'utf8').replace("import { env } from 'cloudflare:workers';",'const env=globalThis.__ddbUsageEnv;').replace("from './game'",'from '+JSON.stringify(moduleURL('../lib/game.ts'))).replace("from './personalities'",'from '+JSON.stringify(moduleURL('../lib/personalities.ts'))).replaceAll('Date.now()','globalThis.__ddbUsageNow()').replaceAll('deal(g,true)','deal(g,true,globalThis.__ddbUsageRandom)').replaceAll('deal(g);','deal(g,false,globalThis.__ddbUsageRandom);');
 const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
 const {createRoom,roomRequest}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
 async function call(code,token,body){const before=totals.queries,cpu=process.cpuUsage();totals.requests++;
  const request=new Request('https://local-usage.test/api/rooms'+(code?'/'+code:''),{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
  const response=await (code?roomRequest(request,code):createRoom(request));const text=await response.text(),data=JSON.parse(text),used=process.cpuUsage(cpu);totals.nodeCpuMs.push((used.user+used.system)/1000);totals.maxQueriesPerRequest=Math.max(totals.maxQueriesPerRequest,totals.queries-before);totals.maxResponseBytes=Math.max(totals.maxResponseBytes,Buffer.byteLength(text));totals.statuses[response.status]=(totals.statuses[response.status]??0)+1;if(!response.ok)throw new Error(response.status+': '+data.error);return data;}
 async function setup(humans){await db.exec('DELETE FROM domino_presence; DELETE FROM domino_rooms;');seed=123;now=Date.UTC(2026,9,23);reset();const c=await call(null,null,{name:'Usage Host',character:0,mode:humans===2?'duo':'four'}),sessions=[{code:c.code,token:c.token}],views=[c.game];
  for(let i=1;i<humans;i++){const joined=await call(c.code,null,{action:'join',name:'Usage '+i,character:i});sessions[joined.game.seat]={code:c.code,token:joined.token};views[joined.game.seat]=joined.game;}
  return {code:c.code,sessions,views};}
 async function start(room){let g=await call(room.code,room.sessions[0].token);for(const [seat,s] of room.sessions.entries())if(s&&seat!==0)g=await call(room.code,s.token,{action:'ready',revision:g.revision});return call(room.code,room.sessions[0].token,{action:'start',revision:g.revision});}
 function report(name,extra={}){const cpu=totals.nodeCpuMs.sort((a,b)=>a-b);const {nodeCpuMs,...rest}=totals;const result={name,...rest,nodeProcessCpuMsDiagnostic:{p50:cpu[Math.floor(cpu.length*.5)]??0,p95:cpu[Math.floor(cpu.length*.95)]??0,max:cpu.at(-1)??0,notCloudflareCpu:true},...extra};console.log(JSON.stringify({scenario:name,requests:rest.requests,rowsRead:rest.rowsRead,rowsWritten:rest.rowsWritten}));return result;}
 const reports=[];
 for(const phase of ['lobby','playing'])for(const humans of [2,4])for(const policy of ['baseline-1200ms','adaptive']){
  const room=await setup(humans);if(phase==='playing')await start(room);
  const views=[];for(const [seat,s] of room.sessions.entries())if(s)views[seat]=await call(room.code,s.token);
  reset();const begin=now,end=now+120000,next=Array.from({length:4},(_,seat)=>room.sessions[seat]?now:Infinity);
  while(true){let seat=next.indexOf(Math.min(...next));if(next[seat]>=end)break;now=next[seat];const view=await call(room.code,room.sessions[seat].token);next[seat]=now+(policy==='baseline-1200ms'?1200:roomPollDelay(view));}
  reports.push(report(phase+'-'+humans+'-human-'+policy,{virtualSeconds:(end-begin)/1000,actions:0}));
 }
 // Full real room lifecycle with four synthetic human clients and deterministic deals.
 const room=await setup(4);let g=await start(room),begin=now;reset();let actions=0;
 while(g.phase!=='match-end'){
  now+=2000;const seat=g.phase==='hand-end'?0:g.turn,s=room.sessions[seat];const own=await call(room.code,s.token);
  const body=own.phase==='hand-end'?{action:'next',revision:own.revision}:own.moves.length?{action:'play',revision:own.revision,...own.moves[0]}:{action:'pass',revision:own.revision};
  g=await call(room.code,s.token,body);actions++;if(actions>2000)throw new Error('Match failed to finish');
 }
 reports.push(report('four-human-complete-match',{virtualSeconds:(now-begin)/1000,actions,hand:g.hand,scores:g.scores,workflow:'Each action preceded by actor refresh; excludes spectator polling. Add this action overhead conservatively to idle-playing projections.'}));
 const result={measuredAt:new Date().toISOString(),method:'Real Miniflare D1 rows_read/rows_written; production room handlers adapted only for local binding and virtual Date.now; deterministic cards; no SSR or browser transport timing',edgeCpuVerified:false,reports};
 const output=process.argv[2];if(!output)throw new Error('Pass an output JSON path');writeFileSync(output,JSON.stringify(result,null,2)+'\n');
}finally{delete globalThis.__ddbUsageRandom;delete globalThis.__ddbUsageEnv;delete globalThis.__ddbUsageNow;await mf.dispose();}
