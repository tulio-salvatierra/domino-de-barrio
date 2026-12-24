import test from 'node:test';
import assert from 'node:assert/strict';
import {moduleURL} from './load-ts.mjs';
const {createGame,advanceAutomatic,deal,view}=await import(moduleURL('../lib/game.ts'));
const {TurnPresentation}=await import(moduleURL('../lib/turn-presentation.ts'));
const {tileOwners,lastPlay,missingNumbers,playWeight,eventText,victoryLine,seatColor,chainReach}=await import(moduleURL('../lib/table-reading.ts'));
const rng=seed=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
function table(seed){const g=createGame('Host','t');g.players=[0,1,2,3].map(i=>({name:'P'+i,token:'t'+i,ready:true,bot:true,character:i}));deal(g,true,rng(seed));return g;}

test('across full bot hands: owners, last tile and pass numbers agree with the real hands',()=>{
 let passes=0,trancas=0;
 for(let seed=1;seed<=60;seed++){
  const g=table(seed),dealt=structuredClone(g.hands),p=new TurnPresentation();p.accept(view(g,0,1));advanceAutomatic(g);const end=view(g,0,2);p.accept(end);
  let f;while((f=p.advance())){
   const v=f.view,owners=tileOwners(v);
   assert.equal(Object.keys(owners).length,v.board.length);
   for(const t of v.board)assert.ok(dealt[owners[t.id]].some(x=>x.id===t.id));
   if(f.event.tileId)assert.equal(lastPlay(v).tileId,f.event.tileId);
   const left=dealt.map(h=>h.filter(t=>!v.board.some(b=>b.id===t.id))),missing=missingNumbers(v);
   if(f.event.kind==='pass'){passes++;assert.ok(missing[f.event.seat].includes(v.board[0].a)&&missing[f.event.seat].includes(v.board.at(-1).b));}
   missing.forEach((ns,s)=>ns.forEach(n=>assert.ok(!left[s].some(t=>t.a===n||t.b===n),`seat ${s} marked without ${n}`)));
   if(f.event.tileId){const n=left[f.event.seat].length,[a,b]=f.event.tileId.split('-');assert.equal(playWeight(v,f.event),n===0?3:n===1?2:a===b?1:0);}
  }
  const line=victoryLine(end);if(end.winner===null)assert.equal(line,null);else{assert.equal(line.seat%2,end.winner);assert.ok(line.text.length);if(!end.counts.includes(0))trancas++;else assert.equal(end.counts[line.seat],0);}
 }
 assert.ok(passes>50);assert.ok(trancas>0);
});
test('a new hand clears colors and pass marks',()=>{const g=table(3);advanceAutomatic(g);deal(g,false,rng(9));const v=view(g,0);assert.deepEqual(tileOwners(v),{});assert.equal(lastPlay(v),null);assert.deepEqual(missingNumbers(v),[[],[],[],[]]);});
test('normal plays state the tile; big plays and passes keep their line',()=>{const g=table(5);advanceAutomatic(g);const v=view(g,0);for(const e of v.events){const text=eventText(v,e);assert.equal(text,e.tileId&&!playWeight(v,e)?`Jugó ${e.tileId}.`:e.text);}});
test('every seat has its own color and the viewer always sees the same one',()=>{for(let me=0;me<4;me++){assert.equal(new Set([0,1,2,3].map(s=>seatColor(s,me))).size,4);assert.equal(seatColor(me,me),seatColor(0,0));}});
test('the chain turns sooner on tall tables and keeps the wide layout before measuring',()=>{assert.equal(chainReach(0,0),4);assert.equal(chainReach(354,300),2);assert.equal(chainReach(640,400),3);assert.equal(chainReach(900,300),4);});
