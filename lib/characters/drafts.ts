import {z} from 'zod';
import {CharacterDraftSchema,CharacterCatalogSchema,type CharacterDraft,type CharacterDefinition} from './schema';
export const MAX_DRAFT_BYTES=256*1024;
const StoreSchema=z.object({version:z.literal(1),drafts:z.array(CharacterDraftSchema).max(50)}).strict();
const bytes=(s:string)=>new TextEncoder().encode(s).length;
export function validateDraft(input:unknown,ownerId:string):CharacterDraft{
 const draft=CharacterDraftSchema.parse(input);
 if(draft.ownerId!==ownerId)throw new Error('Draft belongs to another owner.');
 CharacterCatalogSchema.parse([draft.definition]);return draft;
}
export function createDraft(definition:CharacterDefinition,ownerId:string,duplicate=false):CharacterDraft{
 const copy=structuredClone(definition);
 if(duplicate){copy.id='custom-'+crypto.randomUUID();delete copy.legacyId;copy.revision=1;copy.name=copy.name.slice(0,70)+' (copy)';}
 return validateDraft({draftId:crypto.randomUUID(),ownerId,updatedAt:new Date().toISOString(),status:'draft',sourceRevision:copy.revision,definition:copy},ownerId);
}
export function importDraft(json:string,ownerId:string):CharacterDraft{
 if(bytes(json)>MAX_DRAFT_BYTES)throw new Error('JSON exceeds 256 KB.');
 return validateDraft(JSON.parse(json),ownerId);
}
export function exportDraft(draft:CharacterDraft,ownerId:string){return JSON.stringify(validateDraft(draft,ownerId),null,2);}
export const storageKey=(ownerId:string)=>'domino-character-drafts-v1:'+ownerId;
export type DraftStorage=Pick<Storage,'getItem'|'setItem'>;
export function loadDrafts(storage:DraftStorage,ownerId:string){
 const raw=storage.getItem(storageKey(ownerId));if(!raw)return [];
 if(bytes(raw)>MAX_DRAFT_BYTES)throw new Error('Saved drafts exceed 256 KB.');
 const store=StoreSchema.parse(JSON.parse(raw));const ids=new Set<string>();
 return store.drafts.map(d=>{const valid=validateDraft(d,ownerId);if(ids.has(d.draftId))throw new Error('Duplicate draft identity.');ids.add(d.draftId);return valid;});
}
export function saveDrafts(storage:DraftStorage,ownerId:string,drafts:CharacterDraft[]){
 const value=StoreSchema.parse({version:1,drafts:drafts.map(d=>validateDraft(d,ownerId))});
 const raw=JSON.stringify(value);if(bytes(raw)>MAX_DRAFT_BYTES)throw new Error('Draft library exceeds 256 KB. Export drafts before continuing.');
 storage.setItem(storageKey(ownerId),raw);
}
export function updateDialogue(draft:CharacterDraft,kind:'slam'|'pass'|'win',lines:string[]){
 return {...draft,definition:{...draft.definition,dialogue:{...draft.definition.dialogue,[kind]:[...lines]}}};
}
/** Caller holds the Studio write lock; reject edits based on an older saved snapshot. */
export function saveDraftIfUnchanged(storage:DraftStorage,ownerId:string,draft:CharacterDraft,expected:string|null){
 const next=validateDraft(draft,ownerId),all=loadDrafts(storage,ownerId),existing=all.find(d=>d.draftId===next.draftId);
 if((existing?JSON.stringify(existing):null)!==expected)throw new Error('This draft changed in another tab. Export your edits, then reload the studio and reopen the saved draft before merging.');
 saveDrafts(storage,ownerId,[...all.filter(d=>d.draftId!==next.draftId),next]);return next;
}
