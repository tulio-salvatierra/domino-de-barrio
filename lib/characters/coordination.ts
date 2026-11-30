import {requireStudioWriter} from './writer-protocol';
const pending=new Map<string,Promise<unknown>>();
export const importJournalKey=(owner:string)=>'ddb-import-journal-v1:'+owner;
/** All current Studio writers share this lock. Unsupported browsers fail closed. */
export async function withStudioWrite<T>(owner:string,run:()=>T|Promise<T>,allowRecovery=false):Promise<T>{
 const guarded=()=>{if(typeof window!=='undefined')requireStudioWriter(localStorage,owner);if(!allowRecovery&&typeof window!=='undefined'&&localStorage.getItem(importJournalKey(owner)))throw new Error('An interrupted import needs recovery. Reload the studio before saving.');return run();};
 const key='ddb-studio-write:'+owner;
 if(typeof navigator!=='undefined'&&navigator.locks)return navigator.locks.request(key,guarded);
 if(typeof window!=='undefined')throw new Error('This browser cannot coordinate safe saves. Export a backup and use a browser with Web Locks support.');
 const previous=pending.get(key)??Promise.resolve(),next=previous.catch(()=>{}).then(guarded);pending.set(key,next);
 try{return await next;}finally{if(pending.get(key)===next)pending.delete(key);}
}
