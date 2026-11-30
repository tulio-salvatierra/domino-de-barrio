import {withStudioWrite} from '../characters/coordination';
import {listArtwork,savePreparation} from './storage';
import {defaultPreparation,validatePreparation,type Preparation} from './preparation';
import {assignmentKey,validateAssignment,type Assignment} from './sprites';
import type {DraftStorage} from '../characters/drafts';
export async function commitPreparation(owner:string,assetId:string,value:Preparation,baseline:string,repository={listArtwork,savePreparation}){
 return withStudioWrite(owner,async()=>{const latest=(await repository.listArtwork(owner)).find(a=>a.metadata.id===assetId);
  if(!latest||JSON.stringify(latest.preparation??defaultPreparation(latest.metadata))!==baseline)throw new Error('Crop settings changed in another tab. Reload the studio and reopen the image before merging.');
  const next=validatePreparation(value,latest.metadata),expected=validatePreparation(JSON.parse(baseline),latest.metadata);
  await repository.savePreparation(assetId,owner,next,expected);return next;
 });
}
export async function commitAnimation(storage:DraftStorage,owner:string,draftId:string,value:Assignment,baseline:string|null,repository={listArtwork}){
 return withStudioWrite(owner,async()=>{const key=assignmentKey(owner,draftId),conflict=()=>{if(storage.getItem(key)!==baseline)throw new Error('Animation changed in another tab. Reload the studio and reopen the draft before merging.');};
  conflict();const latest=(await repository.listArtwork(owner)).find(a=>a.metadata.id===value.assetId);if(!latest)throw new Error('Assigned image was removed.');
  const next=validateAssignment(value,latest,latest.preparation??defaultPreparation(latest.metadata),draftId);
  conflict();storage.setItem(key,JSON.stringify(next));return next;
 });
}
