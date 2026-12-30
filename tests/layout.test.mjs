import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
const source=ts.transpileModule(readFileSync(new URL('../lib/table-layout.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {tableLayout}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const deck=[];for(let a=0;a<=6;a++)for(let b=a;b<=6;b++)deck.push({id:a+'-'+b,a,b});
const shuffled=seed=>{const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};const d=[...deck];for(let i=27;i>0;i--){const j=Math.floor(random()*(i+1));[d[i],d[j]]=[d[j],d[i]];}
 // In a real chain two doubles never touch: keep a mixed tile between them.
 const mixed=d.filter(t=>t.a!==t.b),doubles=d.filter(t=>t.a===t.b),gaps=mixed.map((_,i)=>i).sort((a,b)=>((a*7+seed)%21)-((b*7+seed)%21)).slice(0,7);
 return mixed.flatMap((t,i)=>gaps.includes(i)?[doubles[gaps.indexOf(i)],t]:[t]);};
const box=p=>Math.abs(Math.cos(p.angle))>.5?{x:30.5,y:15}:{x:15,y:30.5};
const crosses=(a,b)=>Math.abs(a.x-b.x)<box(a).x+box(b).x&&Math.abs(a.y-b.y)<box(a).y+box(b).y;
// Where a tile touches its neighbor: the center of the given square, or the middle of a double.
const square=(p,side)=>[p.x+side*15.5*Math.cos(p.angle),p.y+side*15.5*Math.sin(p.angle)];
const links=(p,side)=>p.double?[p.x,p.y]:square(p,side);

test('horizontal doubles are crosswise and every tile lies square to the table',()=>{const placed=tableLayout(deck.slice(0,4));assert.equal(placed[0].angle,Math.PI/2);assert.ok(placed.slice(1).every(p=>p.angle===0));});

test('2000 full chains: tiles never overlap and matching squares always touch',()=>{for(let hand=1;hand<=2000;hand++){const d=shuffled(hand),reach=2+hand%3,placed=tableLayout(d,d[hand%28].id,reach);
 for(const p of placed)assert.ok(Math.abs(p.x-360)+box(p).x<=31+62*reach+15.5);
 for(let i=0;i<28;i++)for(let j=i+1;j<28;j++)assert.ok(!crosses(placed[i],placed[j]),JSON.stringify({hand,reach,i,j,a:placed[i],b:placed[j]}));
 for(let i=0;i<27;i++){const [x,y]=links(placed[i],1),[u,v]=links(placed[i+1],-1),near=Math.hypot(x-u,y-v);assert.ok(Math.abs(near-31)<.001,JSON.stringify({hand,reach,i,near,a:placed[i],b:placed[i+1]}));}}});

test('both arms preserve every existing position when new tiles prepend or append',()=>{for(const reach of [2,3,4])for(let hand=1;hand<=80;hand++){const d=shuffled(hand),anchor=d[13],chain=[anchor],remaining=d.filter(t=>t.id!==anchor.id);let previous=tableLayout(chain,anchor.id,reach);for(let i=0;i<remaining.length;i++){if((i+hand)%3)chain.unshift(remaining[i]);else chain.push(remaining[i]);const next=tableLayout(chain,anchor.id,reach);for(const old of previous)assert.deepEqual(next.find(p=>p.id===old.id),old);previous=next;}}});
