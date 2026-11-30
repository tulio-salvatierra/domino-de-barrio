import {z} from 'zod';
import {CharacterDefinitionSchema,LEGACY_IDS} from './schema';
import {CharacterRevisionSchema,createRevisionRegistry} from './revisions';

const ReleaseSchema=z.object({
 history:z.array(CharacterDefinitionSchema).min(1).max(4096),
 active:z.array(CharacterRevisionSchema).min(1).max(256),
 writerVersion:z.number().int().min(1).max(1000000),
 minimumWriter:z.number().int().min(1).max(1000000),
}).strict();
export type CharacterRelease=z.infer<typeof ReleaseSchema>;
// Property order is not part of a character revision's identity.
function canonical(value:unknown):string{
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
 if(value!==null&&typeof value==='object')return '{'+Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([key,item])=>JSON.stringify(key)+':'+canonical(item)).join(',')+'}';
 return JSON.stringify(value)??'null';
}
function inspect(value:unknown){
 const release=ReleaseSchema.parse(value),registry=createRevisionRegistry(release.history,release.active);
 if(release.writerVersion<release.minimumWriter)throw new Error('Release writer cannot satisfy the retained writer floor.');
 for(const id of LEGACY_IDS)if(!registry.active.some(c=>c.id===id))throw new Error('Release must retain every legacy character as active.');
 return {release,registry};
}
/** Explicit release preflight, including rollback: never erase retained data contracts. */
export function assertReleaseTransition(previous:unknown,next:unknown,remainingClients:unknown[]=[]){
 const before=inspect(previous),after=inspect(next);
 if(after.release.minimumWriter<before.release.minimumWriter)throw new Error('Rollback cannot lower the retained writer floor.');
 for(const definition of before.registry.history){
  let retained;try{retained=after.registry.resolve({id:definition.id,revision:definition.revision});}catch{throw new Error('Release drops a retained character revision.');}
  if(canonical(retained)!==canonical(definition))throw new Error('Release changes an immutable character revision.');
 }
 for(const value of remainingClients){
  const client=inspect(value);
  // Every retained revision can still be pinned by an existing table, even after rollback.
  for(const definition of after.registry.history){
   let readable;try{readable=client.registry.resolve({id:definition.id,revision:definition.revision});}catch{throw new Error('Remaining client cannot read every retained table revision.');}
   if(canonical(readable)!==canonical(definition))throw new Error('Remaining client disagrees on an immutable character revision.');
  }
  if(client.release.writerVersion<after.release.minimumWriter)throw new Error('Remaining client must stop writing before this release.');
 }
 return after.registry;
}
