import test from 'node:test';
import assert from 'node:assert/strict';
import {moduleURL} from './load-ts.mjs';
const {CHARACTERS}=await import(moduleURL('../lib/characters/catalog.ts'));
const {assertReleaseTransition}=await import(moduleURL('../lib/characters/release-compatibility.ts'));
const refs=CHARACTERS.map(({id,revision})=>({id,revision}));
const original={history:CHARACTERS,active:refs,writerVersion:1,minimumWriter:1};
const v2={...structuredClone(CHARACTERS[0]),revision:2};v2.dialogue.slam=['Isolated rollout fixture'];
const staged={...original,history:[...CHARACTERS,v2]};
const activated={...staged,active:[{id:v2.id,revision:2},...refs.slice(1)]};
test('read-before-activate rollout blocks old clients and rollback retains both table revisions',()=>{
 assert.throws(()=>assertReleaseTransition(original,staged,[original]),/cannot read/);
 assert.equal(assertReleaseTransition(original,staged,[staged]).active[0].revision,1);
 assert.equal(assertReleaseTransition(staged,activated,[staged,activated]).active[0].revision,2);
 const rollback=assertReleaseTransition(activated,staged,[staged,activated]);
 assert.equal(rollback.active[0].revision,1);assert.equal(rollback.resolve({id:v2.id,revision:2}).dialogue.slam[0],'Isolated rollout fixture');
 assert.throws(()=>assertReleaseTransition(activated,original),/drops/);
});
test('rollback cannot silently reset writer floor or use an incapable writer',()=>{
 const upgraded={...staged,writerVersion:2,minimumWriter:2};
 assert.throws(()=>assertReleaseTransition(staged,upgraded,[staged]),/stop writing/);
 assert.doesNotThrow(()=>assertReleaseTransition(staged,upgraded,[upgraded]));
 assert.throws(()=>assertReleaseTransition(upgraded,staged),/lower/);
 assert.throws(()=>assertReleaseTransition(upgraded,{...upgraded,writerVersion:1}),/cannot satisfy/);
 assert.doesNotThrow(()=>assertReleaseTransition(upgraded,{...upgraded,active:refs},[upgraded]));
});
test('release gate rejects changed history and missing legacy identities without mutating inputs',()=>{
 const changed=structuredClone(staged);changed.history[0].dialogue.slam=['Rewritten'];
 assert.throws(()=>assertReleaseTransition(staged,changed),/immutable/);
 assert.throws(()=>assertReleaseTransition(staged,{...staged,active:refs.slice(1)}),/every legacy/);
 const before=JSON.stringify(activated);assertReleaseTransition(staged,activated,[staged]);assert.equal(JSON.stringify(activated),before);
 assert.equal(CHARACTERS[0].revision,1);
});
