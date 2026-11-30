import test from 'node:test';
import assert from 'node:assert/strict';
import {moduleURL} from './load-ts.mjs';
const {listArtwork}=await import(moduleURL('../lib/character-assets/storage.ts'));
test('successful request followed by transaction abort rejects the image library read',async()=>{
 let closed=0;
 globalThis.indexedDB={open(){const request={};queueMicrotask(()=>{request.result={close(){closed++;},transaction(){const tx={objectStore(){return {index(){return {getAll(){const req={};queueMicrotask(()=>{req.result=[];req.onsuccess();queueMicrotask(()=>tx.onabort());});return req;}};}};}};return tx;}};request.onsuccess();});return request;}};
 try{await assert.rejects(listArtwork('owner'),/read aborted/);assert.equal(closed,1);}finally{delete globalThis.indexedDB;}
});
test('blocked open rejects and closes a late successful connection',async()=>{
 let closed=0;
 globalThis.indexedDB={open(){const request={};queueMicrotask(()=>{request.onblocked();queueMicrotask(()=>{request.result={close(){closed++;}};request.onsuccess();});});return request;}};
 try{await assert.rejects(listArtwork('owner'),/Close other/);await new Promise(resolve=>setTimeout(resolve,0));assert.equal(closed,1);}finally{delete globalThis.indexedDB;}
});
