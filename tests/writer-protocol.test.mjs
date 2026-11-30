import test from 'node:test';
import assert from 'node:assert/strict';
import {moduleURL} from './load-ts.mjs';
const {checkStudioWriter,requireStudioWriter,writerProtocolKey}=await import(moduleURL('../lib/characters/writer-protocol.ts'));
const {commitPreparation,commitAnimation}=await import(moduleURL('../lib/character-assets/coordinated-saves.ts'));
const {defaultPreparation}=await import(moduleURL('../lib/character-assets/preparation.ts'));
const {assignAnimation,gridFrames,assignmentKey}=await import(moduleURL('../lib/character-assets/sprites.ts'));
function memory(){const map=new Map();return {map,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};}
const asset={metadata:{version:1,id:'asset-'+'a'.repeat(64),ownerId:'owner',name:'qa.png',mime:'image/png',width:8,height:8,bytes:70,createdAt:new Date().toISOString()},blob:new Blob([])};asset.preparation=defaultPreparation(asset.metadata);
function assignment(){return assignAnimation(undefined,'draft',asset,asset.preparation,{version:1,assetId:asset.metadata.id,frames:gridFrames(8,8,2,2,160),loop:true,trigger:'idle'});}
test('writer floor is monotonic and malformed or future versions fail closed',()=>{
 const s=memory();requireStudioWriter(s,'owner',1);assert.equal(checkStudioWriter(s,'owner').minimumWriter,1);requireStudioWriter(s,'owner',2);const before=s.getItem(writerProtocolKey('owner'));assert.throws(()=>requireStudioWriter(s,'owner',1),/newer/);assert.equal(s.getItem(writerProtocolKey('owner')),before);assert.equal(checkStudioWriter(s,'owner',2).minimumWriter,2);
 assert.equal(checkStudioWriter(s,'another'),undefined);s.setItem(writerProtocolKey('owner'),'{bad');assert.throws(()=>checkStudioWriter(s,'owner'),/invalid/);assert.equal(s.getItem(writerProtocolKey('owner')),'{bad');
});
test('crop saves reject stale baselines and pass expected state to the transaction',async()=>{
 let stored=structuredClone(asset),writes=0;const repository={listArtwork:async()=>[structuredClone(stored)],savePreparation:async(_id,_owner,next,expected)=>{assert.deepEqual(expected,stored.preparation);writes++;stored.preparation=next;}};
 const baseline=JSON.stringify(asset.preparation),next=structuredClone(asset.preparation);next.output.width=16;next.output.height=16;
 await commitPreparation('owner',asset.metadata.id,next,baseline,repository);await assert.rejects(commitPreparation('owner',asset.metadata.id,asset.preparation,baseline,repository),/changed/);assert.equal(writes,1);assert.equal(stored.preparation.output.width,16);
});
test('animation conflicts reject before overwrite, including edits arriving during image reads',async()=>{
 const s=memory(),base=assignment(),key=assignmentKey('owner','draft');s.setItem(key,JSON.stringify(base));const next=structuredClone(base);next.sprite.frames[0].duration=200;next.animations.idle=next.sprite;
 const baseline=s.getItem(key);await commitAnimation(s,'owner','draft',next,baseline,{listArtwork:async()=>[asset]});await assert.rejects(commitAnimation(s,'owner','draft',base,baseline,{listArtwork:async()=>[asset]}),/changed/);
 const current=s.getItem(key);await assert.rejects(commitAnimation(s,'owner','draft',base,current,{listArtwork:async()=>{s.setItem(key,'legacy edit during read');return [asset];}}),/changed/);assert.equal(s.getItem(key),'legacy edit during read');
});
test('animation save revalidates changed crop and removed source without mutating the assignment',async()=>{
 const s=memory(),base=assignment(),key=assignmentKey('owner','draft');s.setItem(key,JSON.stringify(base));const before=s.getItem(key),changed=structuredClone(asset);changed.preparation.output.width=16;changed.preparation.output.height=16;
 await assert.rejects(commitAnimation(s,'owner','draft',base,before,{listArtwork:async()=>[changed]}),/crop changed/);assert.equal(s.getItem(key),before);
 await assert.rejects(commitAnimation(s,'owner','draft',base,before,{listArtwork:async()=>[]}),/removed/);assert.equal(s.getItem(key),before);
});
