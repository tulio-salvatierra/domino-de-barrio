import {z} from 'zod';
import {CharacterDraftSchema} from '../characters/schema';
import {validateDraft} from '../characters/drafts';
import {AssetMetadataSchema,type LocalArtwork} from './validation';
import {validateStoredArtwork} from './import';
import {PreparationSchema} from './preparation';
import {AssignmentSchema,validateAssignment,type Assignment} from './sprites';
const Pack=z.object({format:z.literal('ddb-character-portable-v1'),draft:CharacterDraftSchema,artwork:z.object({metadata:AssetMetadataSchema,base64:z.string().max(12*1024*1024),preparation:PreparationSchema.optional()}).strict().optional(),assignment:AssignmentSchema.optional()}).strict();
export async function exportPortable(draft:unknown,ownerId:string,artwork?:LocalArtwork,assignment?:Assignment){const valid=validateDraft(draft,ownerId);let encoded;
 if(artwork){await validateStoredArtwork(artwork,ownerId);const bytes=new Uint8Array(await artwork.blob.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));encoded={metadata:artwork.metadata,base64:btoa(binary),preparation:artwork.preparation};}
 if(assignment){if(!artwork?.preparation)throw new Error('Save crop settings before packaging an assignment.');validateAssignment(assignment,artwork,artwork.preparation,valid.draftId);}
 return JSON.stringify(Pack.parse({format:'ddb-character-portable-v1',draft:valid,artwork:encoded,assignment}),null,2);
}
export async function importPortable(text:string,ownerId:string){
 if(new TextEncoder().encode(text).length>13*1024*1024)throw new Error('Portable package exceeds 13 MiB.');const pack=Pack.parse(JSON.parse(text));
 const draft=validateDraft({...pack.draft,draftId:crypto.randomUUID(),ownerId,updatedAt:new Date().toISOString()},ownerId);let artwork:LocalArtwork|undefined,assignment:Assignment|undefined;
 if(pack.artwork){if(!/^[A-Za-z0-9+/]*={0,2}$/.test(pack.artwork.base64))throw new Error('Invalid image encoding.');const bytes=Uint8Array.from(atob(pack.artwork.base64),c=>c.charCodeAt(0));artwork=await validateStoredArtwork({metadata:{...pack.artwork.metadata,ownerId},blob:new Blob([bytes],{type:pack.artwork.metadata.mime}),preparation:pack.artwork.preparation},ownerId);}
 if(pack.assignment){if(!artwork?.preparation)throw new Error('Assignment source or crop missing.');if(pack.assignment.draftId!==pack.draft.draftId)throw new Error('Portable assignment belongs to another draft.');assignment=validateAssignment({...pack.assignment,draftId:draft.draftId},artwork,artwork.preparation);}
 return {draft,artwork,assignment};
}
