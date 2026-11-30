import test from 'node:test';
import assert from 'node:assert/strict';
import {moduleURL} from './load-ts.mjs';
const {readSeatSession,saveSeatSession,clearSeatSession}=await import(moduleURL('../lib/session.ts'));
function memory(){const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};}
test('seat credentials survive durable storage and migrate from original tab storage',()=>{globalThis.window={localStorage:memory(),sessionStorage:memory()};window.sessionStorage.setItem('seat','old');assert.equal(readSeatSession('seat'),'old');saveSeatSession('seat','new');window.sessionStorage=memory();assert.equal(readSeatSession('seat'),'new');clearSeatSession('seat');assert.equal(readSeatSession('seat'),null);});
test('blocked durable storage falls back safely; fully blocked storage reports recovery limitation',()=>{const blocked={getItem(){throw Error();},setItem(){throw Error();},removeItem(){throw Error();}};globalThis.window={localStorage:blocked,sessionStorage:memory()};saveSeatSession('seat','token');assert.equal(readSeatSession('seat'),'token');window.sessionStorage=blocked;assert.equal(readSeatSession('seat'),null);assert.throws(()=>saveSeatSession('seat','token'));assert.doesNotThrow(()=>clearSeatSession('seat'));});
