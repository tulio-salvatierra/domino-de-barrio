import test from 'node:test';
import assert from 'node:assert/strict';
import {moduleURL} from './load-ts.mjs';
const {CHARACTERS}=await import(moduleURL('../lib/characters/catalog.ts'));
const {createDraft}=await import(moduleURL('../lib/characters/drafts.ts'));
const {createRevisionRegistry,extendRevisionRegistry,prepareRevisionCandidate,resolveLegacyRevision,CHARACTER_REVISIONS}=await import(moduleURL('../lib/characters/revisions.ts'));
const {createGame,deal,nextDialogue,view}=await import(moduleURL('../lib/game.ts'));
const refs=CHARACTERS.map(({id,revision})=>({id,revision}));
test('revision history retains old ordered dialogue and freezes independently of input',()=>{
 const changed=structuredClone(CHARACTERS[0]);changed.revision=2;changed.dialogue.slam=['Reviewed new line'];
 const registry=extendRevisionRegistry(CHARACTER_REVISIONS,[changed],[{id:'showman',revision:2},...refs.slice(1)]);
 changed.dialogue.slam[0]='Mutated outside registry';
 assert.deepEqual(registry.resolve(refs[0]).dialogue.slam,CHARACTERS[0].dialogue.slam);
 assert.deepEqual(registry.resolve({id:'showman',revision:2}).dialogue.slam,['Reviewed new line']);
 assert.ok(Object.isFrozen(registry.resolve({id:'showman',revision:2}).dialogue.slam));
 assert.equal(CHARACTER_REVISIONS.active[0].revision,1);
 assert.throws(()=>extendRevisionRegistry(registry,[{...CHARACTERS[0],revision:2}],refs),/replaced/);
 assert.throws(()=>createRevisionRegistry([CHARACTERS[0],CHARACTERS[0]],[refs[0]]),/Duplicate/);
 assert.throws(()=>createRevisionRegistry(CHARACTERS,[{id:'showman',revision:99}]),/missing/);
 assert.throws(()=>registry.resolve({id:'showman',revision:99}),/Unknown/);
 assert.throws(()=>resolveLegacyRevision(0,{id:'jefa',revision:1}),/identity/);
});
test('revision candidates enforce owner, source revision and provenance without activation',()=>{
 const draft=createDraft(CHARACTERS[0],'owner');assert.throws(()=>prepareRevisionCandidate(draft,'owner'),/License/);
 draft.definition.provenance={license:'Owner review required',approval:'Candidate for review'};
 draft.definition.dialogue.slam.push('A candidate phrase');
 const candidate=prepareRevisionCandidate(draft,'owner');assert.equal(candidate.definition.revision,2);assert.deepEqual(candidate.base,refs[0]);assert.equal(candidate.activation,'review-only');
 assert.equal(draft.definition.revision,1);assert.equal(CHARACTER_REVISIONS.active[0].revision,1);
 assert.throws(()=>prepareRevisionCandidate(draft,'other'),/owner/);
 assert.throws(()=>prepareRevisionCandidate({...draft,sourceRevision:2},'owner'),/stale/);
 const custom=createDraft(CHARACTERS[0],'owner',true);custom.definition.provenance=draft.definition.provenance;
 assert.equal(prepareRevisionCandidate(custom,'owner').definition.revision,1);
 const duplicated=createDraft({...CHARACTERS[0],revision:2},'owner',true);duplicated.definition.provenance=draft.definition.provenance;assert.equal(duplicated.sourceRevision,1);assert.equal(prepareRevisionCandidate(duplicated,'owner').definition.revision,1);
 const registry=extendRevisionRegistry(CHARACTER_REVISIONS,[candidate.definition],[{id:'showman',revision:2},...refs.slice(1)]);
 assert.throws(()=>prepareRevisionCandidate(draft,'owner',registry),/stale/);
});
function table(){const g=createGame('Owner','secret');g.players=[0,1,2,3].map(i=>({name:'Player '+i,token:'secret-'+i,character:i,bot:false,ready:true}));return g;}
test('room revision pins survive serialization, next hands and public projection without draft data',()=>{
 const g=table();deal(g,true,()=>.5);assert.deepEqual(g.characterRevisions,refs);
 const restored=JSON.parse(JSON.stringify(g));deal(restored,false,()=>.5);assert.deepEqual(restored.characterRevisions,refs);
 assert.equal(nextDialogue(restored,0,'slam'),nextDialogue(g,0,'slam'));
 assert.deepEqual(view(restored,0).characterRevisions,refs);assert.ok(!JSON.stringify(view(restored,0)).includes('secret-'));
 const previous=table();previous.hand=3;deal(previous,false,()=>.5);assert.deepEqual(previous.characterRevisions,refs);
 const incomplete=table();incomplete.characterRevisions=[refs[0]];assert.throws(()=>deal(incomplete,true),/Incomplete/);
 const untouched=table();untouched.characterRevisions=[{id:'showman',revision:99},...refs.slice(1)];const before=JSON.stringify(untouched);
 assert.throws(()=>deal(untouched,true),/Unknown/);assert.equal(JSON.stringify(untouched),before);
});
const {pinCharacterRevisions}=await import(moduleURL('../lib/characters/revisions.ts'));
test('a release selects v2 only for new matches and retains serialized v1 pins across rollback',()=>{
 const v2={...structuredClone(CHARACTERS[0]),revision:2};v2.dialogue.slam=['Reviewed revision two'];
 const released=extendRevisionRegistry(CHARACTER_REVISIONS,[v2],[{id:'showman',revision:2},...refs.slice(1)]);
 const seats=[0,1,2,3],oldPins=pinCharacterRevisions(seats,2,undefined,released),newPins=pinCharacterRevisions(seats,0,undefined,released);
 assert.deepEqual(oldPins,refs);assert.equal(newPins[0].revision,2);
 assert.deepEqual(pinCharacterRevisions(seats,3,JSON.parse(JSON.stringify(oldPins)),released),refs);
 const rollback=extendRevisionRegistry(released,[],refs);
 assert.deepEqual(pinCharacterRevisions(seats,3,JSON.parse(JSON.stringify(newPins)),rollback),newPins);
 assert.deepEqual(rollback.resolve(newPins[0]).dialogue.slam,['Reviewed revision two']);
 assert.throws(()=>pinCharacterRevisions(seats,3,newPins,CHARACTER_REVISIONS),/Unknown/);
});
test('malformed or partial pins fail before dialogue counters or game state mutate',()=>{
 for(const bad of [[refs[0]], [refs[0],null,refs[2],refs[3]], [{...refs[0],revision:0},...refs.slice(1)], [{id:'jefa',revision:1},...refs.slice(1)]]){
  const g=table();g.hand=2;g.characterRevisions=bad;const before=JSON.stringify(g);
  assert.throws(()=>nextDialogue(g,0,'slam'));assert.equal(JSON.stringify(g),before);
  assert.throws(()=>deal(g,false));assert.equal(JSON.stringify(g),before);
 }
});
const {assertClientRevisions,CharacterCompatibilityError}=await import(moduleURL('../lib/characters/compatibility.ts'));
test('two client histories accept old pins and reject unknown future pins before adopting state',()=>{
 const v2={...structuredClone(CHARACTERS[0]),revision:2},newClient=extendRevisionRegistry(CHARACTER_REVISIONS,[v2],[{id:'showman',revision:2},...refs.slice(1)]);
 const oldSnapshot={players:table().players,hand:2,characterRevisions:refs},newSnapshot={...oldSnapshot,characterRevisions:[{id:'showman',revision:2},...refs.slice(1)]};
 assert.deepEqual(assertClientRevisions(JSON.parse(JSON.stringify(oldSnapshot)),newClient),refs);
 assert.deepEqual(assertClientRevisions(JSON.parse(JSON.stringify(newSnapshot)),newClient),newSnapshot.characterRevisions);
 let adopted=oldSnapshot;assert.throws(()=>{assertClientRevisions(newSnapshot,CHARACTER_REVISIONS);adopted=newSnapshot;},CharacterCompatibilityError);assert.equal(adopted,oldSnapshot);
 assert.match(new CharacterCompatibilityError().message,/asiento sigue reservado/);
});
