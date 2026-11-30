import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {moduleURL} from './load-ts.mjs';
const registry=await import(moduleURL('../lib/characters/index.ts'));
const {CHARACTERS,CharacterDefinitionSchema,CharacterCatalogSchema,CharacterDraftSchema,findCharacter,resolveCharacter,characterId,personality,portraitCharacter,legacySpeech}=registry;
const baseline=JSON.parse(readFileSync(new URL('./fixtures/legacy-characters.json',import.meta.url)));
const {default:Character}=await import(moduleURL('../app/character.tsx'));
const clone=()=>structuredClone(CHARACTERS[0]);
test('four immutable legacy mappings and every original ordered dialogue line',()=>{
 assert.deepEqual(CHARACTERS.map(c=>[c.legacyId,c.id]),[[0,'showman'],[1,'jefa'],[2,'vocero'],[3,'mandamas']]);
 for(let i=0;i<4;i++){assert.deepEqual(personality(i),baseline[i]);assert.equal(findCharacter(CHARACTERS[i].id),CHARACTERS[i]);assert.ok(Object.isFrozen(CHARACTERS[i].dialogue.slam));}
 assert.throws(()=>{CHARACTERS[0].id='changed';},TypeError);
});
test('portrait crop and SSR presentation parity for all moods and actions',()=>{
 const crops=[[0,510],[510,389],[899,446],[1345,429]];
 for(let i=0;i<4;i++)for(const mood of ['idle','thinking','confident','happy','frustrated'])for(const action of [null,'place','slam']){
  const c=CHARACTERS[i];assert.deepEqual(c.portrait,{asset:'/characters-v2.webp',width:1774,height:887,crop:{x:crops[i][0],y:0,width:crops[i][1],height:887}});
  const html=renderToStaticMarkup(createElement(Character,{seat:i,mood,action}));assert.ok(html.includes(`viewBox="${crops[i][0]} 0 ${crops[i][1]} 887"`));assert.ok(html.includes('mood-'+mood));assert.equal(html.includes('cast-thought'),mood==='thinking');assert.equal(html.includes('cast-aura'),mood==='confident'||action==='slam');assert.equal(html.includes('cast-drop-tile'),!!action);
 }
 const css=readFileSync(new URL('../app/globals.css',import.meta.url),'utf8');assert.match(css,/@media\s*\(prefers-reduced-motion:\s*reduce\)/);assert.match(css,/\.cast-sprite/);
});
test('legacy fallbacks remain consumer-specific',()=>{
 for(const value of [undefined,null,'1',-1,4,NaN,1.5]){assert.equal(characterId(value,2),2);assert.deepEqual(personality(value),baseline[0]);assert.equal(findCharacter(value),undefined);assert.equal(resolveCharacter(value),CHARACTERS[0]);}
 assert.equal(resolveCharacter('unknown'),CHARACTERS[0]);assert.equal(portraitCharacter(-1),CHARACTERS[3]);assert.equal(portraitCharacter(4),CHARACTERS[0]);
 for(let i=0;i<4;i++)assert.deepEqual(legacySpeech(i),{rate:[1.04,.96,1.13,.9][i],pitch:[1.13,.95,1.02,.78][i],volume:.85,language:'es-VE'});
 assert.equal(legacySpeech(-1).rate,undefined);
});
test('schema rejects invalid versions, assets, geometry, presets, speech, text and drafts',()=>{
 const mutations=[c=>c.schemaVersion=2,c=>c.id='bad id',c=>c.revision=0,c=>c.portrait.asset='https://evil.test/a.png',c=>c.portrait.asset='/../secret',c=>c.portrait.asset='data:image/svg+xml,bad',c=>c.portrait.width=1,c=>c.portrait.crop.x=1774,c=>c.portrait.crop.width=-1,c=>c.animations.moods=['eval'],c=>c.effects=['score'],c=>c.voice.rate=11,c=>c.voice.pitch=-1,c=>c.voice.volume=2,c=>c.dialogue.pass=[],c=>c.dialogue.slam=['x'.repeat(281)],c=>c.name='<script>alert(1)</script>',c=>c.description='javascript:evil()',c=>c.ownerId='private'];
 for(const mutate of mutations){const c=clone();mutate(c);assert.equal(CharacterDefinitionSchema.safeParse(c).success,false);}
 assert.equal(CharacterCatalogSchema.safeParse([clone(),clone()]).success,false);
 const wrong=clone();wrong.id='jefa';assert.equal(CharacterCatalogSchema.safeParse([wrong]).success,false);
 assert.equal(CharacterDraftSchema.safeParse({...clone(),status:'draft'}).success,false);
});
test('browser speech keeps voice preference, cancellation, parameters and disabled fallback',async()=>{
 const {speak}=await import(moduleURL('../lib/voice.ts'));const calls=[];const voices=[{lang:'en-US'},{lang:'es-ES'},{lang:'es-MX'}];
 globalThis.window={speechSynthesis:{getVoices:()=>voices,cancel:()=>calls.push('cancel'),speak:u=>calls.push(u)}};globalThis.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
 try{for(let i=0;i<4;i++){speak('hola',true,i);const u=calls.at(-1);assert.equal(calls.at(-2),'cancel');assert.equal(u.voice,voices[2]);assert.equal(u.rate,CHARACTERS[i].voice.rate);assert.equal(u.pitch,CHARACTERS[i].voice.pitch);assert.equal(u.volume,.85);}const n=calls.length;speak('hola',false);assert.equal(calls.length,n);}finally{delete globalThis.window;delete globalThis.SpeechSynthesisUtterance;}
});
test('practice rotation and its actual UI assignment remain the original numeric roster',()=>{
 const source=readFileSync(new URL('../app/domino.tsx',import.meta.url),'utf8');assert.ok(source.includes('character:(character+i)%4'));
 for(let selected=0;selected<4;selected++)assert.deepEqual(Array.from({length:4},(_,i)=>personality((selected+i)%4).name),Array.from({length:4},(_,i)=>baseline[(selected+i)%4].name));
});
