import test from 'node:test';
import assert from 'node:assert/strict';
import {moduleURL} from './load-ts.mjs';
const {bundledResearch,parseResearch,adoptResearch,currentResearchBase}=await import(moduleURL('../lib/character-research/import.ts'));
const {gridFrames,validateSprite}=await import(moduleURL('../lib/character-assets/sprites.ts'));
const {importPortable,exportPortable}=await import(moduleURL('../lib/character-assets/portable.ts'));
const {createDraft}=await import(moduleURL('../lib/characters/drafts.ts'));
test('bundled 13 research originals validate as four unapproved overlays',()=>{const p=bundledResearch();assert.equal(p.proposals.length,4);assert.equal(Object.keys(p.files).filter(k=>k.startsWith('research/original/')).length,13);assert.equal(p.proposals.flatMap(p=>p.dialogueCandidates).length,61);for(const item of p.proposals)assert.deepEqual(item.approvedChanges,{});});
test('research rejects unknown files and conflicting identity without partial adoption',()=>{const p=bundledResearch();assert.throws(()=>parseResearch({version:1,files:{...p.files,'../bad.js':'evil'}}));const files={...p.files},key='character-builder/proposals/showman.json';const altered=JSON.parse(files[key]);altered.legacyIndex=3;files[key]=JSON.stringify(altered);assert.throws(()=>parseResearch({version:1,files}));assert.equal(currentResearchBase('showman').legacyId,0);});
test('selective adoption appends only supported selected phrases and preserves identity and original order',()=>{const p=bundledResearch().proposals[0],base=currentResearchBase(p.characterId),c=p.dialogueCandidates.find(c=>c.candidateLegacyBucket==='slam'&&!c.requiresNewEventSupport);const next=adoptResearch(base,p,[c.id]);assert.deepEqual(next.dialogue.slam.slice(0,-1),base.dialogue.slam);assert.equal(next.dialogue.slam.at(-1),c.text);assert.equal(next.id,base.id);assert.deepEqual(next.portrait,base.portrait);assert.deepEqual(next.voice,base.voice);assert.deepEqual(adoptResearch(base,p,[]),base);assert.throws(()=>adoptResearch(base,p,[p.dialogueCandidates.find(c=>c.requiresNewEventSupport).id]));assert.throws(()=>adoptResearch(base,p,['unknown']));});
test('sprite grid bounds, geometry, durations and animation count are enforced',()=>{const frames=gridFrames(512,256,4,2,160);assert.equal(frames.length,8);assert.deepEqual(frames.at(-1),{x:384,y:128,width:128,height:128,duration:160});const s={version:1,assetId:'asset-'+'a'.repeat(64),frames,trigger:'slam',loop:false};assert.equal(validateSprite(s,512,256).frames.length,8);assert.throws(()=>gridFrames(512,256,3,1,160));assert.throws(()=>gridFrames(512,256,16,8,160));assert.throws(()=>validateSprite({...s,frames:[{...frames[0],x:500}]},512,256));assert.throws(()=>validateSprite({...s,frames:[{...frames[0],duration:0}]},512,256));});
test('portable draft roundtrip rebinds ownership and identity, rejects corrupted metadata and oversized input',async()=>{const draft=createDraft(currentResearchBase('jefa'),'owner-one');const text=await exportPortable(draft,'owner-one');const imported=await importPortable(text,'owner-two');assert.equal(imported.draft.ownerId,'owner-two');assert.notEqual(imported.draft.draftId,draft.draftId);assert.deepEqual(imported.draft.definition,draft.definition);await assert.rejects(()=>importPortable(text.replace('ddb-character-portable-v1','bad'),'owner-two'));await assert.rejects(()=>importPortable('x'.repeat(14*1024*1024),'owner-two'));});
const {assignAnimation,validateAssignment}=await import(moduleURL('../lib/character-assets/sprites.ts'));
const {defaultPreparation}=await import(moduleURL('../lib/character-assets/preparation.ts'));
const {storeSelectedResearch}=await import(moduleURL('../lib/character-research/import.ts'));
const artwork={metadata:{version:1,id:'asset-'+'a'.repeat(64),ownerId:'owner',name:'sprite.png',mime:'image/png',width:64,height:64,bytes:100,createdAt:new Date().toISOString()},blob:new Blob([])};
const preparation=defaultPreparation(artwork.metadata);
const clip=trigger=>({version:1,assetId:artwork.metadata.id,frames:gridFrames(64,64,2,2,160),loop:true,trigger});
test('draft assignment retains independent mood/action clips and pins reviewed crop settings',()=>{
 const idle=assignAnimation(undefined,'draft',artwork,preparation,clip('idle')),slam=assignAnimation(idle,'draft',artwork,preparation,clip('slam'));
 assert.deepEqual(Object.keys(slam.animations).sort(),['idle','slam']);assert.deepEqual(slam.animations.idle,idle.sprite);assert.equal(idle.animations.slam,undefined);
 assert.deepEqual(validateAssignment(JSON.parse(JSON.stringify(slam)),artwork,preparation,'draft'),slam);
 const changed=structuredClone(preparation);changed.crop.x=1;changed.crop.width=63;changed.output.width=63;assert.throws(()=>validateAssignment(slam,artwork,changed,'draft'),/crop changed/);
 assert.throws(()=>validateAssignment(slam,artwork,preparation,'other'),/another draft/);
 const mismatch=structuredClone(slam);mismatch.animations.slam.trigger='pass';assert.throws(()=>validateAssignment(mismatch,artwork,preparation));
 const invalid=structuredClone(slam);invalid.animations.idle.frames[0].x=999;assert.throws(()=>validateAssignment(invalid,artwork,preparation));
});
test('legacy single-clip assignments remain readable and migrate when another state is saved',()=>{
 const legacy={version:1,draftId:'draft',assetId:artwork.metadata.id,sprite:clip('happy')};assert.equal(validateAssignment(legacy,artwork,preparation,'draft').sprite.trigger,'happy');
 const migrated=assignAnimation(legacy,'draft',artwork,preparation,clip('thinking'));assert.ok(migrated.animations.happy);assert.ok(migrated.animations.thinking);assert.deepEqual(migrated.preparation,preparation);
});
test('selected research adoption commits atomically and failed validation/quota preserves saved data',()=>{
 const p=bundledResearch().proposals[0],base=currentResearchBase(p.characterId),values=new Map(),storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
 const before=JSON.stringify(base);assert.throws(()=>storeSelectedResearch(storage,'owner',base,p,[]));assert.equal(values.size,0);
 const candidate=p.dialogueCandidates.find(c=>c.candidateLegacyBucket==='slam'&&!c.requiresNewEventSupport),draft=storeSelectedResearch(storage,'owner',base,p,[candidate.id]);assert.ok([...values.values()][0].includes(draft.draftId));const snapshot=[...values.values()][0];
 assert.throws(()=>storeSelectedResearch(storage,'owner',base,p,['not_a_field']));assert.equal([...values.values()][0],snapshot);
 assert.throws(()=>storeSelectedResearch({...storage,setItem(){throw new Error('quota');}},'owner',base,p,['description']),/quota/);assert.equal([...values.values()][0],snapshot);assert.equal(JSON.stringify(base),before);
});
test('portable export rejects an assignment for another draft before any image can be published',async()=>{
 const draft=createDraft(currentResearchBase('showman'),'owner');await assert.rejects(exportPortable(draft,'owner',undefined,{version:1,draftId:'other',assetId:artwork.metadata.id,sprite:clip('idle')}));
});
const {persistPortable}=await import(moduleURL('../lib/character-assets/package-storage.ts'));
async function validArtwork(){const bytes=Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')),id='asset-'+Buffer.from(await crypto.subtle.digest('SHA-256',bytes)).toString('hex');const a={metadata:{...artwork.metadata,id,width:1,height:1,bytes:bytes.length},blob:new Blob([bytes],{type:'image/png'})};a.preparation=defaultPreparation(a.metadata);return a;}
async function portableFixture(){const a=await validArtwork(),draft=createDraft(currentResearchBase('jefa'),'owner'),idle={version:1,assetId:a.metadata.id,frames:gridFrames(1,1,1,1,160),loop:true,trigger:'idle'},assignment=assignAnimation(assignAnimation(undefined,draft.draftId,a,a.preparation,idle),draft.draftId,a,a.preparation,{...idle,trigger:'slam'});return {draft,artwork:a,assignment};}
function ports(){const data=new Map(),images=new Map();return {data,images,storage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},repository:{listArtwork:async()=>[...images.values()],putArtwork:async a=>images.set(a.metadata.id,a),deleteArtwork:async id=>images.delete(id)}};}
test('portable image, preparation and multi-state animations survive validation and owner rebind',async()=>{
 const original=await portableFixture(),text=await exportPortable(original.draft,'owner',original.artwork,original.assignment),roundtrip=await importPortable(text,'another-owner');assert.equal(roundtrip.assignment.draftId,roundtrip.draft.draftId);assert.deepEqual(Object.keys(roundtrip.assignment.animations).sort(),['idle','slam']);assert.deepEqual(roundtrip.artwork.preparation,original.artwork.preparation);assert.deepEqual(Buffer.from(await roundtrip.artwork.blob.arrayBuffer()),Buffer.from(await original.artwork.blob.arrayBuffer()));
 const changed=JSON.parse(text);changed.assignment.draftId='other';await assert.rejects(importPortable(JSON.stringify(changed),'owner'),/another draft/);
 await assert.rejects(exportPortable(original.draft,'owner',original.artwork,{...original.assignment,draftId:'other'}),/another draft/);
});
test('portable persistence commits source, assignment and draft, and leaves existing source intact',async()=>{
 const pack=await portableFixture(),p=ports();await persistPortable(pack,'owner',p.storage,p.repository);assert.equal(p.images.size,1);assert.ok([...p.data.values()].some(s=>s.includes(pack.draft.draftId)));await assert.rejects(persistPortable(pack,'owner',p.storage,p.repository),/identity/);assert.equal(p.images.size,1);
});
test('portable persistence compensates assignment/draft failures and reports incomplete rollback',async()=>{
 const pack=await portableFixture(),p=ports();const storage={...p.storage,setItem(k,v){if(k.startsWith('domino-character-drafts'))throw new Error('quota');p.storage.setItem(k,v);}};
 await assert.rejects(persistPortable(pack,'owner',storage,p.repository),/quota/);assert.equal(p.images.size,0);assert.equal(p.data.size,0);
 await assert.rejects(persistPortable(pack,'owner',storage,{...p.repository,deleteArtwork:async()=>{throw new Error('disk unavailable');}}),/rollback incomplete/);
});
test('conflicting existing crop settings fail before any draft or image mutation',async()=>{
 const pack=await portableFixture(),p=ports(),existing=structuredClone(pack.artwork);existing.preparation.output.width=2;existing.preparation.output.height=2;p.images.set(existing.metadata.id,existing);await assert.rejects(persistPortable(pack,'owner',p.storage,p.repository),/different crop/);assert.equal(p.data.size,0);assert.equal(p.images.get(existing.metadata.id).preparation.output.width,2);
});
test('contradictory active clips and foreign draft merges are rejected',()=>{
 const a=assignAnimation(undefined,'draft',artwork,preparation,clip('idle')),wrong=structuredClone(a);wrong.animations.idle.frames[0].duration=500;assert.throws(()=>validateAssignment(wrong,artwork,preparation),/Active animation/);assert.throws(()=>assignAnimation(a,'different-draft',artwork,preparation,clip('slam')),/another draft/);assert.throws(()=>validateSprite(clip('idle'),NaN,64),/dimensions/);
});

test('portable import preserves a draft saved while image storage is pending',async()=>{
 const pack=await portableFixture(),p=ports(),other=createDraft(currentResearchBase('showman'),'owner');
 const {saveDrafts,loadDrafts}=await import(moduleURL('../lib/characters/drafts.ts'));
 const repository={...p.repository,putArtwork:async a=>{await p.repository.putArtwork(a);saveDrafts(p.storage,'owner',[other]);}};
 await persistPortable(pack,'owner',p.storage,repository);
 assert.deepEqual(loadDrafts(p.storage,'owner').map(d=>d.draftId),[other.draftId,pack.draft.draftId]);
});
test('concurrent portable imports retain both drafts and one shared source',async()=>{
 const first=await portableFixture(),second=await portableFixture(),p=ports();
 await Promise.all([persistPortable(first,'owner',p.storage,p.repository),persistPortable(second,'owner',p.storage,p.repository)]);
 const {loadDrafts}=await import(moduleURL('../lib/characters/drafts.ts'));assert.equal(loadDrafts(p.storage,'owner').length,2);assert.equal(p.images.size,1);
 assert.ok(p.data.has('ddb-sprite-v1:owner:'+first.draft.draftId));assert.ok(p.data.has('ddb-sprite-v1:owner:'+second.draft.draftId));
});
test('failed concurrent import completes compensation before the next import uses its source',async()=>{
 const first=await portableFixture(),second=await portableFixture(),p=ports();let failed=false;
 const storage={...p.storage,setItem(k,v){if(!failed&&k.startsWith('domino-character-drafts')){failed=true;throw new Error('quota');}p.storage.setItem(k,v);}};
 const results=await Promise.allSettled([persistPortable(first,'owner',storage,p.repository),persistPortable(second,'owner',storage,p.repository)]);
 assert.equal(results[0].status,'rejected');assert.equal(results[1].status,'fulfilled');assert.equal(p.images.size,1);assert.ok(!p.data.has('ddb-sprite-v1:owner:'+first.draft.draftId));assert.ok(p.data.has('ddb-sprite-v1:owner:'+second.draft.draftId));
});
const {writeImportJournal,recoverImportUnlocked}=await import(moduleURL('../lib/character-assets/import-recovery.ts'));
const {importJournalKey,withStudioWrite}=await import(moduleURL('../lib/characters/coordination.ts'));
test('recovery distinguishes every import crash boundary and is idempotent',async()=>{
 const {saveDrafts,loadDrafts}=await import(moduleURL('../lib/characters/drafts.ts'));
 for(const stage of ['intent','image','assignment','commit']){
  const pack=await portableFixture(),p=ports();writeImportJournal(p.storage,'owner',{version:1,ownerId:'owner',draft:pack.draft,assetId:pack.artwork.metadata.id,createdSource:true,assignment:pack.assignment});
  if(stage!=='intent')p.images.set(pack.artwork.metadata.id,pack.artwork);
  if(stage==='assignment'||stage==='commit')p.storage.setItem('ddb-sprite-v1:owner:'+pack.draft.draftId,JSON.stringify(pack.assignment));
  if(stage==='commit')saveDrafts(p.storage,'owner',[pack.draft]);
  assert.equal(await recoverImportUnlocked(p.storage,'owner',p.repository),true);
  assert.equal(p.storage.getItem(importJournalKey('owner')),null);assert.equal(await recoverImportUnlocked(p.storage,'owner',p.repository),false);
  assert.equal(p.images.size,stage==='commit'?1:0);assert.equal(loadDrafts(p.storage,'owner').length,stage==='commit'?1:0);
 }
});
test('recovery preserves shared sources, refuses foreign/conflicting data, and retries interrupted cleanup',async()=>{
 const pack=await portableFixture(),p=ports(),other=await portableFixture();const {saveDrafts}=await import(moduleURL('../lib/characters/drafts.ts'));
 p.images.set(pack.artwork.metadata.id,pack.artwork);saveDrafts(p.storage,'owner',[other.draft]);p.storage.setItem('ddb-sprite-v1:owner:'+other.draft.draftId,JSON.stringify(other.assignment));
 const journal={version:1,ownerId:'owner',draft:pack.draft,assetId:pack.artwork.metadata.id,createdSource:true,assignment:pack.assignment};writeImportJournal(p.storage,'owner',journal);
 await recoverImportUnlocked(p.storage,'owner',p.repository);assert.equal(p.images.size,1);
 writeImportJournal(p.storage,'owner',journal);const key='ddb-sprite-v1:owner:'+pack.draft.draftId;p.storage.setItem(key,'foreign assignment');await assert.rejects(recoverImportUnlocked(p.storage,'owner',p.repository),/changed/);assert.equal(p.storage.getItem(key),'foreign assignment');assert.ok(p.storage.getItem(importJournalKey('owner')));
 p.storage.removeItem(key);const failing={...p.storage,removeItem(k){if(k===importJournalKey('owner'))throw new Error('cleanup denied');p.storage.removeItem(k);}};await assert.rejects(recoverImportUnlocked(failing,'owner',p.repository),/cleanup denied/);await recoverImportUnlocked(p.storage,'owner',p.repository);assert.equal(p.images.size,1);
 assert.throws(()=>writeImportJournal(p.storage,'other',journal),/owner|identity/);
});
test('journal quota failure writes nothing and post-commit cleanup failure never rolls back saved data',async()=>{
 const pack=await portableFixture(),p=ports();const denied={...p.storage,setItem(){throw new Error('journal quota');}};
 await assert.rejects(persistPortable(pack,'owner',denied,p.repository),/journal quota/);assert.equal(p.images.size,0);assert.equal(p.data.size,0);
 const cleanupDenied={...p.storage,removeItem(k){if(k===importJournalKey('owner'))throw new Error('cleanup denied');p.storage.removeItem(k);}};
 await assert.rejects(persistPortable(pack,'owner',cleanupDenied,p.repository),/Import committed/);assert.equal(p.images.size,1);assert.ok([...p.data.values()].some(v=>v.includes(pack.draft.draftId)));await recoverImportUnlocked(p.storage,'owner',p.repository);assert.equal(p.images.size,1);
});
test('all coordinated writer types share one owner queue',async()=>{
 const order=[];let release;const gate=new Promise(resolve=>{release=resolve;});
 const first=withStudioWrite('queue-test',async()=>{order.push('import');await gate;order.push('import done');});
 const second=withStudioWrite('queue-test',()=>order.push('draft'));await new Promise(r=>setTimeout(r,0));assert.deepEqual(order,['import']);release();await Promise.all([first,second]);assert.deepEqual(order,['import','import done','draft']);
});
test('corrupt or conflicting committed recovery data is preserved for manual repair',async()=>{
 const pack=await portableFixture(),p=ports(),key=importJournalKey('owner');p.storage.setItem(key,'broken journal');await assert.rejects(recoverImportUnlocked(p.storage,'owner',p.repository));assert.equal(p.storage.getItem(key),'broken journal');
 writeImportJournal(p.storage,'owner',{version:1,ownerId:'owner',draft:pack.draft,assetId:pack.artwork.metadata.id,createdSource:true,assignment:pack.assignment});
 const {saveDrafts}=await import(moduleURL('../lib/characters/drafts.ts'));const edited=structuredClone(pack.draft);edited.definition.name='Legacy tab edit';saveDrafts(p.storage,'owner',[edited]);p.images.set(pack.artwork.metadata.id,pack.artwork);const before=[...p.data.entries()];await assert.rejects(recoverImportUnlocked(p.storage,'owner',p.repository),/conflicts/);assert.deepEqual([...p.data.entries()],before);assert.equal(p.images.size,1);
});
test('browser writers fail closed for pending recovery and unavailable cross-tab locks',async()=>{
 const descriptors=Object.fromEntries(['window','navigator','localStorage'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));let called=false;
 try{
  Object.defineProperty(globalThis,'window',{configurable:true,value:{}});Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>k.startsWith('ddb-import-journal')?'{pending}':null,setItem(){}}});Object.defineProperty(globalThis,'navigator',{configurable:true,value:{locks:{request:async(_key,run)=>run()}}});
  await assert.rejects(withStudioWrite('owner',()=>{called=true;}),/interrupted import/);assert.equal(called,false);
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{}});await assert.rejects(withStudioWrite('owner',()=>{called=true;}),/cannot coordinate/);assert.equal(called,false);
 }finally{for(const [key,descriptor] of Object.entries(descriptors)){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}}
});
