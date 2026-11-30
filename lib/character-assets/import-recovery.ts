import {z} from 'zod';
import {CharacterDraftSchema} from '../characters/schema';
import {loadDrafts,validateDraft,type DraftStorage} from '../characters/drafts';
import {importJournalKey} from '../characters/coordination';
import {AssignmentSchema,assignmentKey} from './sprites';
import {listArtwork,deleteArtwork} from './storage';
const Journal=z.object({version:z.literal(1),ownerId:z.string(),draft:CharacterDraftSchema,assetId:z.string().regex(/^asset-[a-f0-9]{64}$/).optional(),createdSource:z.boolean(),assignment:AssignmentSchema.optional()}).strict();
export type ImportJournal=z.infer<typeof Journal>;
type Store=DraftStorage&Pick<Storage,'removeItem'>;
export function writeImportJournal(storage:Store,owner:string,value:ImportJournal){const valid=Journal.parse(value);validateDraft(valid.draft,owner);if(valid.ownerId!==owner||valid.assignment&&(valid.assignment.draftId!==valid.draft.draftId||valid.assignment.assetId!==valid.assetId))throw new Error('Recovery journal identity mismatch.');storage.setItem(importJournalKey(owner),JSON.stringify(valid));}
/** Caller owns the Studio lock. Never guess when the journal conflicts with stored data. */
export async function recoverImportUnlocked(storage:Store,owner:string,repository:Pick<{listArtwork:typeof listArtwork;deleteArtwork:typeof deleteArtwork},'listArtwork'|'deleteArtwork'>={listArtwork,deleteArtwork}){
 const raw=storage.getItem(importJournalKey(owner));if(!raw)return false;if(raw.length>1024*1024)throw new Error('Recovery journal exceeds its limit.');
 const journal=Journal.parse(JSON.parse(raw));validateDraft(journal.draft,owner);if(journal.ownerId!==owner||journal.assignment&&(journal.assignment.draftId!==journal.draft.draftId||journal.assignment.assetId!==journal.assetId))throw new Error('Recovery journal identity mismatch.');
 const drafts=loadDrafts(storage,owner),committed=drafts.find(d=>d.draftId===journal.draft.draftId),key=assignmentKey(owner,journal.draft.draftId),assignment=storage.getItem(key),expected=journal.assignment?JSON.stringify(journal.assignment):null;
 if(committed){
  if(JSON.stringify(committed)!==JSON.stringify(journal.draft)||assignment!==expected)throw new Error('Committed import conflicts with recovery data. Export backups before repair.');
  if(journal.assetId&&!(await repository.listArtwork(owner)).some(a=>a.metadata.id===journal.assetId))throw new Error('Committed import source is missing. Restore its portable backup.');
 }else{
  if(assignment!==null&&assignment!==expected)throw new Error('Recovery assignment changed in another client. Export backups before repair.');
  if(assignment!==null)storage.removeItem(key);
  if(journal.createdSource&&journal.assetId){
   const shared=drafts.some(d=>{const value=storage.getItem(assignmentKey(owner,d.draftId));return value&&JSON.parse(value).assetId===journal.assetId;});
   if(!shared)await repository.deleteArtwork(journal.assetId,owner);
  }
 }
 storage.removeItem(importJournalKey(owner));return true;
}
