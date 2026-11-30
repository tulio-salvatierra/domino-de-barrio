import {withStudioWrite,importJournalKey} from '../characters/coordination';
import {writeImportJournal,recoverImportUnlocked} from './import-recovery';
import {validateDraft,loadDrafts,saveDrafts,type DraftStorage} from '../characters/drafts';
import {listArtwork,putArtwork,deleteArtwork} from './storage';
import {validateStoredArtwork} from './import';
import {defaultPreparation,validatePreparation} from './preparation';
import {validateAssignment,assignmentKey,type Assignment} from './sprites';
import type {CharacterDraft} from '../characters/schema';
import type {LocalArtwork} from './validation';
type Package={draft:CharacterDraft;artwork?:LocalArtwork;assignment?:Assignment};
type Repository={listArtwork:typeof listArtwork;putArtwork:typeof putArtwork;deleteArtwork:typeof deleteArtwork};
type StoragePort=DraftStorage&Pick<Storage,'removeItem'>;
export async function persistPortable(pack:Package,ownerId:string,storage:StoragePort,repository:Repository={listArtwork,putArtwork,deleteArtwork}){
 return withStudioWrite(ownerId,async()=>{await recoverImportUnlocked(storage,ownerId,repository);return persistUnlocked(pack,ownerId,storage,repository);},true);
}
export async function recoverPortable(storage:StoragePort,ownerId:string){if(!storage.getItem(importJournalKey(ownerId)))return false;return withStudioWrite(ownerId,()=>recoverImportUnlocked(storage,ownerId),true);}
async function persistUnlocked(pack:Package,ownerId:string,storage:StoragePort,repository:Repository){
 const draft=validateDraft(pack.draft,ownerId),drafts=loadDrafts(storage,ownerId);
 if(drafts.some(d=>d.draftId===draft.draftId))throw new Error('Portable draft identity already exists. Reimport the package to create a fresh draft.');
 const artwork=pack.artwork?await validateStoredArtwork(pack.artwork,ownerId):undefined;
 const assignment=pack.assignment?(artwork?validateAssignment(pack.assignment,artwork,artwork.preparation??defaultPreparation(artwork.metadata),draft.draftId):(()=>{throw new Error('Assigned artwork missing.');})()):undefined;
 const before=await repository.listArtwork(ownerId),existing=before.find(a=>a.metadata.id===artwork?.metadata.id);
 if(existing&&artwork){const old=validatePreparation(existing.preparation??defaultPreparation(existing.metadata),existing.metadata),next=validatePreparation(artwork.preparation??defaultPreparation(artwork.metadata),artwork.metadata);if(JSON.stringify(old)!==JSON.stringify(next))throw new Error('Existing image uses different crop settings. Reconcile it before import.');}
 const key=assignmentKey(ownerId,draft.draftId);if(storage.getItem(key)!==null)throw new Error('Assignment identity already exists.');
 writeImportJournal(storage,ownerId,{version:1,ownerId,draft,assetId:artwork?.metadata.id,createdSource:!!artwork&&!existing,assignment});
 let committed=false;
 try{
  if(artwork&&!existing){await repository.putArtwork(artwork,ownerId);}
  // Image verification/storage awaits can allow another local save to complete.
  // Merge with the latest library immediately before the synchronous commit.
  const latest=loadDrafts(storage,ownerId);
  if(latest.some(d=>d.draftId===draft.draftId))throw new Error('Portable draft identity already exists. Reimport the package to create a fresh draft.');
  if(storage.getItem(key)!==null)throw new Error('Assignment identity already exists.');
  if(assignment){storage.setItem(key,JSON.stringify(assignment));}
  saveDrafts(storage,ownerId,[...latest,draft]);committed=true;
  storage.removeItem(importJournalKey(ownerId));
 }catch(error){
  if(committed)throw new Error('Import committed, but recovery cleanup is pending. Reload the studio: '+String(error));
  try{await recoverImportUnlocked(storage,ownerId,repository);}catch(cleanup){throw new Error(String(error)+'; rollback incomplete: '+String(cleanup));}
  throw error;
 }
 return draft;
}
