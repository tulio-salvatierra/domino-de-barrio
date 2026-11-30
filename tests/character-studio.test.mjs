import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import ts from 'typescript';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {moduleURL} from './load-ts.mjs';
const {CHARACTERS}=await import(moduleURL('../lib/characters/catalog.ts'));
const {createDraft,validateDraft,importDraft,exportDraft,saveDrafts,loadDrafts,storageKey,updateDialogue,MAX_DRAFT_BYTES}=await import(moduleURL('../lib/characters/drafts.ts'));
const owner='verified-owner';
function memoryStorage(){const values=new Map();return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};}
test('studio drafts copy originals without mutating published definitions; duplicates get new identities',()=>{
 const snapshot=JSON.stringify(CHARACTERS);for(const c of CHARACTERS){const d=createDraft(c,owner);assert.equal(d.definition.id,c.id);assert.equal(d.definition.legacyId,c.legacyId);d.definition.name='Edited';d.definition.dialogue.slam.reverse();const dup=createDraft(c,owner,true);assert.match(dup.definition.id,/^custom-/);assert.equal(dup.definition.legacyId,undefined);assert.notEqual(dup.draftId,d.draftId);assert.equal(dup.sourceRevision,c.revision);validateDraft(dup,owner);}assert.equal(JSON.stringify(CHARACTERS),snapshot);
});
test('draft library persists and reloads only for its owner, preserving dialogue order',()=>{
 const storage=memoryStorage(),draft=createDraft(CHARACTERS[2],owner);const edited=updateDialogue(draft,'slam',['third','first','second']);assert.equal(draft.definition.dialogue.slam[0],CHARACTERS[2].dialogue.slam[0]);saveDrafts(storage,owner,[edited]);assert.deepEqual(loadDrafts(storage,owner),[edited]);assert.deepEqual(loadDrafts(storage,'other'),[]);assert.throws(()=>saveDrafts(storage,'other',[edited]));
});
test('validated JSON export/import round-trips draft metadata and ordered definition fields',()=>{
 const d=createDraft(CHARACTERS[1],owner);d.definition.dialogue.pass=['two','one'];d.definition.provenance={source:'Original studio artwork',license:'Review pending',approval:'Owner draft'};assert.deepEqual(importDraft(exportDraft(d,owner),owner),d);
});
test('invalid imports cannot replace an existing draft or saved library',()=>{
 const storage=memoryStorage(),d=createDraft(CHARACTERS[0],owner);saveDrafts(storage,owner,[d]);const before=storage.getItem(storageKey(owner));
 for(const json of ['{',JSON.stringify({...d,status:'published'}),JSON.stringify({...d,ownerId:'other'}),' '.repeat(MAX_DRAFT_BYTES+1)])assert.throws(()=>importDraft(json,owner));
 for(const asset of ['https://example.com/a.png','javascript:alert(1)','/../../private','data:image/svg+xml,evil']){const bad=structuredClone(d);bad.definition.portrait.asset=asset;assert.throws(()=>importDraft(JSON.stringify(bad),owner));}
 const bad=structuredClone(d);bad.definition.schemaVersion=2;assert.throws(()=>importDraft(JSON.stringify(bad),owner));bad.definition.schemaVersion=1;bad.definition.legacyId=3;assert.throws(()=>importDraft(JSON.stringify(bad),owner));
 assert.equal(storage.getItem(storageKey(owner)),before);assert.deepEqual(loadDrafts(storage,owner),[d]);
});
test('storage reports corrupt, oversized and unavailable data instead of silently replacing it',()=>{
 const storage=memoryStorage();storage.setItem(storageKey(owner),'broken');assert.throws(()=>loadDrafts(storage,owner));assert.equal(storage.getItem(storageKey(owner)),'broken');storage.setItem(storageKey(owner),' '.repeat(MAX_DRAFT_BYTES+1));assert.throws(()=>loadDrafts(storage,owner));assert.throws(()=>saveDrafts({setItem(){throw new Error('quota');}},owner,[createDraft(CHARACTERS[0],owner)]),/quota/);
});
test('custom crop preview uses shared renderer without touching runtime catalog',async()=>{
 const {CharacterPortrait}=await import(moduleURL('../app/character.tsx'));const d=createDraft(CHARACTERS[0],owner,true),before=JSON.stringify(CHARACTERS);d.definition.portrait.crop={x:2,y:3,width:300,height:700};const html=renderToStaticMarkup(createElement(CharacterPortrait,{definition:d.definition,mood:'happy',action:'slam'}));assert.ok(html.includes('viewBox="2 3 300 700"'));assert.ok(html.includes('mood-happy character-slam'));assert.equal(JSON.stringify(CHARACTERS),before);
});
test('studio preview has no game, room, fetch or multiplayer state dependencies',()=>{
 for(const path of ['../app/character-builder/studio.tsx','../lib/characters/drafts.ts']){const source=readFileSync(new URL(path,import.meta.url),'utf8');assert.doesNotMatch(source,/from ['"].*(?:\/rooms|\/game|\/domino)['"]|\bfetch\s*\(|\/api\/rooms|sessionStorage/);}
 const source=readFileSync(new URL('../app/character-builder/studio.tsx',import.meta.url),'utf8');assert.match(source,/speakConfigured/);assert.match(source,/beforeunload/);assert.match(source,/studio-reduced/);assert.match(source,/CharacterPortrait/);assert.match(source,/<Board/);
});
const encode=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const require=createRequire(import.meta.url);
let page=readFileSync(new URL('../app/character-builder/page.tsx',import.meta.url),'utf8')
 .replace("import {requireChatGPTUser,chatGPTSignOutPath} from '../chatgpt-auth';","const requireChatGPTUser=async()=>{if(!globalThis.__studioUser)throw new Error('SIGNIN');return globalThis.__studioUser;};const chatGPTSignOutPath=()=>'/signout';")
 .replace("from '../../lib/admin-access'","from '"+moduleURL('../lib/admin-access.ts')+"'")
 .replace("import Studio from './studio';","const Studio=()=>null;");
const compiled=ts.transpileModule(page,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText.replace('"react/jsx-runtime"',JSON.stringify(pathToFileURL(require.resolve('react/jsx-runtime')).href));
const {default:Page}=await import(encode(compiled));
test('actual server page gates studio props with verified-owner predicate',async()=>{
 try{globalThis.__studioUser=null;await assert.rejects(Page(),/SIGNIN/);for(const user of [{userId:'guest',email:'other@example.com'},{userId:'',email:'salvacorp@gmail.com'}]){globalThis.__studioUser=user;const result=await Page();assert.match(renderToStaticMarkup(result),/Owner access only/);assert.equal(result.props.ownerId,undefined);}globalThis.__studioUser={userId:owner,email:'salvacorp@gmail.com'};assert.equal((await Page()).props.ownerId,owner);}finally{delete globalThis.__studioUser;}
});
test('configured speech preview uses edited voice without mutating runtime voices',async()=>{
 const {speakConfigured,stopSpeech}=await import(moduleURL('../lib/voice.ts'));const calls=[];globalThis.window={speechSynthesis:{getVoices:()=>[],cancel:()=>calls.push('cancel'),speak:u=>calls.push(u)}};globalThis.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
 try{speakConfigured('Draft phrase',true,{language:'es-VE',rate:1.5,pitch:1.4,volume:.3});assert.deepEqual([calls[1].text,calls[1].lang,calls[1].rate,calls[1].pitch,calls[1].volume],['Draft phrase','es-VE',1.5,1.4,.3]);stopSpeech();assert.equal(calls.at(-1),'cancel');}finally{delete globalThis.window;delete globalThis.SpeechSynthesisUtterance;}
});
test('stale draft snapshots cannot overwrite another tab, while independent drafts merge',async()=>{
 const {saveDraftIfUnchanged}=await import(moduleURL('../lib/characters/drafts.ts'));
 const storage=memoryStorage(),first=createDraft(CHARACTERS[0],owner),second=createDraft(CHARACTERS[1],owner);saveDrafts(storage,owner,[first]);const baseline=JSON.stringify(first);
 saveDraftIfUnchanged(storage,owner,second,null);const changed=structuredClone(first);changed.definition.name='Other tab';saveDraftIfUnchanged(storage,owner,changed,baseline);
 const stale=structuredClone(first);stale.definition.name='Stale edit';assert.throws(()=>saveDraftIfUnchanged(storage,owner,stale,baseline),/another tab/);assert.deepEqual(loadDrafts(storage,owner).map(d=>d.definition.name),[second.definition.name,'Other tab']);
});
