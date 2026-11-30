import {defaultPreparation,validatePreparation,type Preparation} from './preparation';
import {MAX_ASSETS,MAX_LIBRARY_BYTES,AssetMetadataSchema,libraryCanAdd,type LocalArtwork} from './validation';
import {validateStoredArtwork} from './import';
const STORE='artwork';
function openDatabase():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{
 if(typeof indexedDB==='undefined'){reject(new Error('Local image storage is unavailable.'));return;}
 let abandoned=false;
 const request=indexedDB.open('domino-character-artwork',1);
 request.onupgradeneeded=()=>{const store=request.result.createObjectStore(STORE,{keyPath:'key'});store.createIndex('ownerId','ownerId');};
 request.onerror=()=>reject(request.error);request.onblocked=()=>{abandoned=true;reject(new Error('Close other studio tabs and retry image storage.'));};
 request.onsuccess=()=>{const db=request.result;if(abandoned){db.close();return;}db.onversionchange=()=>db.close();resolve(db);};
});}
export async function listArtwork(ownerId:string):Promise<LocalArtwork[]>{
 const db=await openDatabase();let records:LocalArtwork[];
 try{records=await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readonly'),req=tx.objectStore(STORE).index('ownerId').getAll(ownerId);let result:LocalArtwork[]=[];req.onsuccess=()=>{try{result=req.result.map(r=>({metadata:r.metadata,blob:r.blob,preparation:r.preparation}));}catch(e){reject(e);tx.abort();}};req.onerror=()=>reject(req.error??new Error('Local image read failed.'));tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error??new Error('Local image read aborted.'));tx.onerror=()=>reject(tx.error??new Error('Local image read failed.'));});}finally{db.close();}
 if(records.length>MAX_ASSETS||records.reduce((n,r)=>n+AssetMetadataSchema.parse(r.metadata).bytes,0)>MAX_LIBRARY_BYTES)throw new Error('Stored asset library exceeds its limits.');
 // Fail closed: never turn an unvalidated stored blob into a preview URL.
 return Promise.all(records.map(r=>validateStoredArtwork(r,ownerId)));
}
export async function putArtwork(artwork:LocalArtwork,ownerId:string){
 const valid=await validateStoredArtwork(artwork,ownerId),db=await openDatabase();
 try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE),req=store.index('ownerId').getAll(ownerId);let failure:unknown;
  req.onsuccess=()=>{try{libraryCanAdd(req.result.map(r=>r.metadata),valid.metadata);const existing=req.result.find(r=>r.metadata.id===valid.metadata.id);store.put({key:ownerId+':'+valid.metadata.id,ownerId,...valid,...(existing?.preparation?{preparation:existing.preparation}:{})});}catch(e){failure=e;tx.abort();}};
  tx.oncomplete=()=>resolve();tx.onabort=()=>reject(failure??tx.error??new Error('Local image save aborted.'));tx.onerror=()=>reject(tx.error);
 });}finally{db.close();}
}
export async function deleteArtwork(id:string,ownerId:string){const db=await openDatabase();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).delete(ownerId+':'+id);tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);tx.onerror=()=>reject(tx.error);});}finally{db.close();}}

/** Update only preparation metadata in the existing artwork record, never source bytes. */
export async function savePreparation(assetId:string,ownerId:string,value:Preparation,expected?:Preparation){
 const db=await openDatabase();try{await new Promise<void>((resolve,reject)=>{
 const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE),req=store.get(ownerId+':'+assetId);let failure:unknown;
 req.onsuccess=()=>{try{const record=req.result;if(!record||record.ownerId!==ownerId)throw new Error('Local source asset is missing.');const metadata=AssetMetadataSchema.parse(record.metadata);if(metadata.ownerId!==ownerId)throw new Error('Asset owner mismatch.');if(expected&&JSON.stringify(validatePreparation(record.preparation??defaultPreparation(metadata),metadata))!==JSON.stringify(validatePreparation(expected,metadata)))throw new Error('Crop settings changed in another tab. Reload the studio before merging.');const preparation=validatePreparation(value,metadata);store.put({...record,preparation});}catch(e){failure=e;tx.abort();}};
 tx.oncomplete=()=>resolve();tx.onabort=()=>reject(failure??tx.error??new Error('Crop settings were not saved.'));tx.onerror=()=>reject(tx.error);
 });}finally{db.close();}
}
