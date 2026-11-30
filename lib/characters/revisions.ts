import {z} from 'zod';
import {CHARACTERS} from './catalog';
import {CharacterCatalogSchema,CharacterDefinitionSchema,LEGACY_IDS,type CharacterDefinition,type CharacterDraft} from './schema';
import {validateDraft} from './drafts';
export const CharacterRevisionSchema=z.object({id:CharacterDefinitionSchema.shape.id,revision:CharacterDefinitionSchema.shape.revision}).strict();
export type CharacterRevision=z.infer<typeof CharacterRevisionSchema>;
const key=(ref:CharacterRevision)=>`${ref.id}@${ref.revision}`;
function freeze<T>(value:T):T{if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;}
/** Append-only history; replacing a known identity/revision is always rejected. */
export function createRevisionRegistry(history:unknown,active:unknown){
 const definitions=z.array(CharacterDefinitionSchema).min(1).max(4096).parse(history),refs=z.array(CharacterRevisionSchema).min(1).max(256).parse(active);
 const entries=new Map<string,CharacterDefinition>();
 for(const definition of definitions){CharacterCatalogSchema.parse([definition]);const id=key(definition);if(entries.has(id))throw new Error('Duplicate immutable character revision.');entries.set(id,freeze(definition));}
 const selected=refs.map(ref=>{const definition=entries.get(key(ref));if(!definition)throw new Error('Active character revision is missing from history.');return definition;});
 CharacterCatalogSchema.parse(selected);
 const resolve=(value:unknown)=>{const ref=CharacterRevisionSchema.parse(value),definition=entries.get(key(ref));if(!definition)throw new Error('Unknown character revision.');return definition;};
 return Object.freeze({resolve,active:freeze(selected),history:freeze(definitions)});
}
// Future reviewed releases append history and select active revisions in source.
// Drafts, imports and release-candidate downloads never mutate this registry.
export const CHARACTER_REVISIONS=createRevisionRegistry(CHARACTERS,CHARACTERS.map(({id,revision})=>({id,revision})));
export function legacyRevision(index:number):CharacterRevision{return {id:LEGACY_IDS[index]??LEGACY_IDS[0],revision:1};}
export function resolveLegacyRevision(index:number,ref?:CharacterRevision){
 const expected=legacyRevision(index);if(ref&&ref.id!==expected.id)throw new Error('Character revision does not match legacy identity.');
 return CHARACTER_REVISIONS.resolve(ref??expected);
}
/** A review artifact only: no registry mutation, asset activation or publication. */
export function prepareRevisionCandidate(draft:CharacterDraft,ownerId:string,registry=CHARACTER_REVISIONS){
 const valid=validateDraft(draft,ownerId),definition=valid.definition;
 if(!definition.provenance?.license?.trim()||!definition.provenance?.approval?.trim())throw new Error('License and approval notes are required for review.');
 const previous=registry.active.find(c=>c.id===definition.id);
 if(previous){if(valid.sourceRevision!==previous.revision||definition.revision!==previous.revision)throw new Error('Draft is based on a stale or reassigned revision. Rebase it for review.');if(definition.legacyId!==previous.legacyId)throw new Error('Legacy identity cannot change.');}
 else if(valid.sourceRevision!==1||definition.revision!==1||definition.legacyId!==undefined)throw new Error('Invalid new character revision.');
 const revision=Math.max(0,...registry.history.filter(c=>c.id===definition.id).map(c=>c.revision))+1;
 const proposed=CharacterDefinitionSchema.parse({...definition,revision});CharacterCatalogSchema.parse([proposed]);
 return {format:'ddb-character-revision-candidate-v1' as const,base:previous?{id:previous.id,revision:previous.revision}:null,definition:proposed,activation:'review-only' as const};
}
/** Verify an append-only release against retained history before selecting any revision. */
export function extendRevisionRegistry(previous:ReturnType<typeof createRevisionRegistry>,additions:unknown,active:unknown){
 const next=z.array(CharacterDefinitionSchema).max(256).parse(additions);
 for(const definition of next){const earlier=previous.history.filter(c=>c.id===definition.id);if(earlier.some(c=>c.revision>=definition.revision))throw new Error('Historical revisions cannot be replaced or reused.');}
 return createRevisionRegistry([...previous.history,...next],active);
}

/** Validate the entire table pin set before resolving any seat or mutating a match. */
export function pinCharacterRevisions(indices:number[],hand:number,existing?:unknown,registry=CHARACTER_REVISIONS):CharacterRevision[]{
 if(indices.length!==4)throw new Error('Incomplete character revision seats.');
 let refs:CharacterRevision[];
 if(existing!==undefined){
  if(!Array.isArray(existing)||existing.length!==4)throw new Error('Incomplete character revision pins.');
  refs=z.array(CharacterRevisionSchema).length(4).parse(existing);
 }else refs=indices.map(index=>{const legacy=legacyRevision(index),active=hand===0?registry.active.find(c=>c.id===legacy.id):undefined;return active?{id:active.id,revision:active.revision}:legacy;});
 refs.forEach((ref,i)=>{if(ref.id!==legacyRevision(indices[i]).id)throw new Error('Character revision does not match legacy identity.');registry.resolve(ref);});
 return refs;
}
