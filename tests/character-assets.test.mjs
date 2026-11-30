import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {moduleURL} from './load-ts.mjs';
const {inspectImage,validateFile,libraryCanAdd,MAX_IMAGE_BYTES,MAX_ASSETS,MAX_LIBRARY_BYTES,AssetMetadataSchema}=await import(moduleURL('../lib/character-assets/validation.ts'));
const {importArtwork,validateStoredArtwork}=await import(moduleURL('../lib/character-assets/import.ts'));
const {CHARACTERS}=await import(moduleURL('../lib/characters/catalog.ts'));
const {CharacterDefinitionSchema}=await import(moduleURL('../lib/characters/schema.ts'));
const {CharacterPortrait}=await import(moduleURL('../app/character.tsx'));
const png=new Uint8Array(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64'));
const webp=new Uint8Array(readFileSync(new URL('../public/characters-v2.webp',import.meta.url)));
const file=(bytes=png,name='concept.png',type='image/png')=>new File([bytes],name,{type});
function chunk(tag,data){const b=new Uint8Array(12+data.length);new DataView(b.buffer).setUint32(0,data.length);b.set(Buffer.from(tag),4);b.set(data,8);return b;}
function concat(...arrays){return new Uint8Array(Buffer.concat(arrays.map(a=>Buffer.from(a))));}
const meta=(id='a',bytes=png.length)=>({version:1,id:'asset-'+id.repeat(64),ownerId:'owner',name:'concept.png',mime:'image/png',width:1,height:1,bytes,createdAt:new Date().toISOString()});
test('asset inspection accepts static PNG and the real existing WebP atlas',()=>{
 assert.deepEqual(inspectImage(png),{mime:'image/png',width:1,height:1});assert.deepEqual(inspectImage(webp),{mime:'image/webp',width:1774,height:887});assert.deepEqual(validateFile(file(),png),inspectImage(png));assert.deepEqual(validateFile(file(webp,'atlas.webp','image/webp'),webp),inspectImage(webp));
});
test('asset import rejects type/extension spoofing, SVG, truncated and trailing data',()=>{
 for(const f of [file(png,'fake.webp','image/png'),file(png,'fake.png','image/webp'),file(png,'fake.png','')])assert.throws(()=>validateFile(f,png));
 for(const bytes of [new Uint8Array(),new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>bad()</script></svg>'),png.slice(0,40),concat(png,[1]),webp.slice(0,40)])assert.throws(()=>inspectImage(bytes));
});
test('image dimensions, animation flags and resource limits are enforced before decode',()=>{
 for(const dimension of [0,4097,65535]){const p=png.slice();new DataView(p.buffer).setUint32(16,dimension);assert.throws(()=>inspectImage(p));}
 const animated=concat(png.slice(0,33),chunk('acTL',new Uint8Array(8)),png.slice(33));assert.throws(()=>inspectImage(animated),/Animated/);
 const extended=new Uint8Array(30);extended.set(Buffer.from('RIFF'),0);new DataView(extended.buffer).setUint32(4,22,true);extended.set(Buffer.from('WEBPVP8X'),8);new DataView(extended.buffer).setUint32(16,10,true);extended[20]=2;assert.throws(()=>inspectImage(extended),/Animated/);
 assert.throws(()=>inspectImage(new Uint8Array(MAX_IMAGE_BYTES+1)));assert.throws(()=>validateFile({name:'a.png',type:'image/png',size:png.length+1},png));
});
test('local library limits and duplicate content handling are deterministic',()=>{
 const list=Array.from({length:MAX_ASSETS},(_,i)=>meta(i.toString(16).padStart(2,'0').repeat(32).slice(0,1)));assert.throws(()=>libraryCanAdd(list,meta('f')));assert.doesNotThrow(()=>libraryCanAdd([meta()],meta()));
 assert.throws(()=>libraryCanAdd(Array.from({length:8},(_,i)=>({...meta(String(i)),bytes:MAX_LIBRARY_BYTES/8})),meta('f')));
 assert.equal(AssetMetadataSchema.safeParse({...meta(),name:'<script>'}).success,false);assert.equal(AssetMetadataSchema.safeParse({...meta(),ownerId:''}).success,false);
});
test('browser import canonicalizes, hashes, preserves dimensions and closes bitmap',async()=>{
 let closed=0;const calls=[];globalThis.createImageBitmap=async()=>({width:1,height:1,close(){closed++;}});globalThis.document={createElement:tag=>{assert.equal(tag,'canvas');return {getContext:()=>({drawImage:(...args)=>calls.push(args)}),toBlob:(cb,mime)=>{assert.equal(mime,'image/png');cb(new Blob([png],{type:mime}));}};}};
 try{const result=await importArtwork(file(),'owner');assert.equal(closed,1);assert.equal(calls.length,1);assert.match(result.metadata.id,/^asset-[a-f0-9]{64}$/);assert.equal(result.metadata.bytes,png.length);assert.equal(result.metadata.width,1);assert.deepEqual(await validateStoredArtwork(result,'owner'),result);
 const repeat=await importArtwork(file(),'owner');assert.equal(repeat.metadata.id,result.metadata.id);
 await assert.rejects(validateStoredArtwork(result,'other'),/another owner/);await assert.rejects(validateStoredArtwork({...result,metadata:{...result.metadata,id:'asset-'+'0'.repeat(64)}},'owner'),/integrity/);
 }finally{delete globalThis.createImageBitmap;delete globalThis.document;}
});
test('decode mismatch and conversion failure reject without returning an asset',async()=>{
 let closed=0;globalThis.createImageBitmap=async()=>({width:2,height:1,close(){closed++;}});
 try{await assert.rejects(importArtwork(file(),'owner'),/dimensions/);assert.equal(closed,1);
 globalThis.createImageBitmap=async()=>({width:1,height:1,close(){closed++;}});globalThis.document={createElement:()=>({getContext:()=>({drawImage(){}}),toBlob:cb=>cb(null)})};await assert.rejects(importArtwork(file(),'owner'),/conversion/);assert.equal(closed,2);
 let read=false;await assert.rejects(importArtwork({size:MAX_IMAGE_BYTES+1,arrayBuffer(){read=true;}},'owner'),/8 MiB/);assert.equal(read,false);
 }finally{delete globalThis.createImageBitmap;delete globalThis.document;}
});
test('stored blob validation rejects metadata and byte tampering',async()=>{
 await assert.rejects(validateStoredArtwork({metadata:meta(),blob:new Blob([png],{type:'image/webp'})},'owner'),/Invalid stored/);await assert.rejects(validateStoredArtwork({metadata:{...meta(),width:2},blob:new Blob([png],{type:'image/png'})},'owner'),/metadata/);
});
test('local artwork uses existing SVG portrait layout without relaxing published schema',()=>{
 const before=JSON.stringify(CHARACTERS),html=renderToStaticMarkup(createElement(CharacterPortrait,{definition:CHARACTERS[1],previewArtwork:{url:'blob:https://studio.test/local',width:100,height:200},mood:'thinking',action:'slam'}));assert.match(html,/viewBox="0 0 100 200"/);assert.match(html,/href="blob:https:\/\/studio.test\/local"/);assert.match(html,/cast-thought/);assert.match(html,/character-slam/);
 const changed=structuredClone(CHARACTERS[1]);changed.portrait.asset='blob:https://studio.test/local';assert.equal(CharacterDefinitionSchema.safeParse(changed).success,false);assert.equal(JSON.stringify(CHARACTERS),before);
 assert.throws(()=>renderToStaticMarkup(createElement(CharacterPortrait,{definition:CHARACTERS[0],previewArtwork:{url:'https://evil.test/a.png',width:100,height:200}})),/Invalid local/);
});
test('artwork feature has no server uploads, room mutations or catalog publication',()=>{
 for(const path of ['../app/character-builder/asset-library.tsx','../lib/character-assets/import.ts','../lib/character-assets/storage.ts']){const src=readFileSync(new URL(path,import.meta.url),'utf8');assert.doesNotMatch(src,/\bfetch\s*\(|\/api\/rooms|from ['"].*\/rooms['"]|sessionStorage|r2|supabase/);}
});
test('IndexedDB adapter surfaces unsupported-browser storage instead of reporting success',async()=>{
 const {listArtwork}=await import(moduleURL('../lib/character-assets/storage.ts'));await assert.rejects(listArtwork('owner'),/unavailable/);
});
