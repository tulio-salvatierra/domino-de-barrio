import test from 'node:test';
import assert from 'node:assert/strict';
import {moduleURL} from './load-ts.mjs';
const G=await import(moduleURL('../lib/game.ts'));
const S=await import(moduleURL('../lib/story.ts'));
test('every point lights a window and 100 lights the whole house',()=>{
 assert.deepEqual(S.windowLight(0),[0,0,0,0]);assert.deepEqual(S.windowLight(30),[1,.2,0,0]);
 assert.equal(S.litWindows(99),3);assert.equal(S.litWindows(100),4);assert.equal(S.litWindows(143),4);
 assert.deepEqual([0,22,25,99,100,120].map(S.pointsToWindow),[25,3,25,1,0,0]);
});
test('El Mandamás always plays against you and nobody is repeated',()=>{
 for(const c of [0,1,2,3]){const seats=S.storySeats(c);assert.equal(seats[1],S.BOSS);assert.notEqual(seats[0],S.BOSS);assert.equal(new Set(seats).size,4);if(c!==S.BOSS)assert.equal(seats[0],c);}
});
test('progress survives a reload, bad data and blocked storage',()=>{
 const data=new Map(),store=()=>({getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)});
 assert.deepEqual(S.readWon(store),[]);S.saveWon(store,'carmen');S.saveWon(store,'carmen');assert.deepEqual(S.readWon(store),['carmen']);
 for(const bad of ['{','null','[]','{"won":"x"}','{"won":[1,"carmen"]}']){data.set('ddb-historia',bad);assert.ok(S.readWon(store).every(x=>x==='carmen'));}
 const blocked=()=>{throw new Error('blocked');};assert.deepEqual(S.readWon(blocked),[]);assert.deepEqual(S.saveWon(blocked,'carmen'),['carmen']);
});
test('Carmen warns when El Mandamás is about to win',()=>{
 assert.match(S.carmenLine(20,80),/Mandamás/);assert.doesNotMatch(S.carmenLine(90,80),/Mandamás/);assert.match(S.carmenLine(80,10),/Falta una/);
});
test('a match resumes between hands and is forgotten when it ends',()=>{
 const data=new Map(),store=()=>({getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)});
 const g=G.createGame('Tú','local');g.players=g.players.map((p,i)=>({name:'P'+i,token:'t'+i,bot:i>0,ready:true,character:i}));
 G.deal(g,true);S.saveMatch(store,g);assert.equal(S.readMatch(store),null);
 for(let n=0;n<200&&g.phase==='playing';n++)G.botMove(g);
 assert.equal(g.phase,'hand-end');S.saveMatch(store,g);const back=S.readMatch(store);assert.deepEqual(back.scores,g.scores);
 G.deal(back);assert.equal(back.phase,'playing');assert.equal(back.hand,2);
 g.phase='match-end';S.saveMatch(store,g);assert.equal(S.readMatch(store),null);
 for(const bad of ['{','{"phase":"hand-end"}','7']){data.set('ddb-historia-partida',bad);assert.equal(S.readMatch(store),null);}
});
