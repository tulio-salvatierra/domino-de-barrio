import {z} from 'zod';
import type {DraftStorage} from './drafts';
export const STUDIO_WRITER_VERSION=1;
export const writerProtocolKey=(owner:string)=>'ddb-studio-writer-v1:'+owner;
const Protocol=z.object({version:z.literal(1),minimumWriter:z.number().int().min(1).max(1000000)}).strict();
export function checkStudioWriter(storage:Pick<DraftStorage,'getItem'>,owner:string,client=STUDIO_WRITER_VERSION){
 const raw=storage.getItem(writerProtocolKey(owner));if(raw&&raw.length>1024)throw new Error('Studio compatibility record is invalid. Export backups before repair.');
 let record;try{record=raw?Protocol.parse(JSON.parse(raw)):undefined;}catch{throw new Error('Studio compatibility record is invalid. Export backups before repair.');}
 if(record&&record.minimumWriter>client)throw new Error('A newer Studio version has saved here. Export your edits and reload every older Studio tab before saving.');
 return record;
}
/** Under the shared lock, raise the writer floor; never downgrade it. */
export function requireStudioWriter(storage:DraftStorage,owner:string,client=STUDIO_WRITER_VERSION){
 const version=Protocol.shape.minimumWriter.parse(client),record=checkStudioWriter(storage,owner,version);
 if(!record||record.minimumWriter<version)storage.setItem(writerProtocolKey(owner),JSON.stringify({version:1,minimumWriter:version}));
}
