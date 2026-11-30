import {validatePreparation} from './preparation';
import {MAX_IMAGE_BYTES,AssetMetadataSchema,inspectImage,validateFile,type LocalArtwork} from './validation';
/** Decode and re-encode through the browser: retain alpha, discard ancillary metadata. */
export async function importArtwork(file:File,ownerId:string):Promise<LocalArtwork>{
 if(file.size>MAX_IMAGE_BYTES)throw new Error('Image exceeds 8 MiB.');
 const bytes=new Uint8Array(await file.arrayBuffer()),info=validateFile(file,bytes);
 const bitmap=await createImageBitmap(file);
 try{
  if(bitmap.width!==info.width||bitmap.height!==info.height)throw new Error('Decoded image dimensions do not match the file header.');
  const canvas=document.createElement('canvas');canvas.width=info.width;canvas.height=info.height;
  const context=canvas.getContext('2d');if(!context)throw new Error('Image decoding is unavailable in this browser.');context.drawImage(bitmap,0,0);
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Image conversion failed.')),info.mime,1));
  const normalized=new Uint8Array(await blob.arrayBuffer()),output=inspectImage(normalized);
  if(output.width!==info.width||output.height!==info.height||output.mime!==info.mime)throw new Error('This browser cannot preserve the imported image format.');
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',normalized))).map(x=>x.toString(16).padStart(2,'0')).join('');
  const name=file.name.replace(/[<>\x00-\x1f/\\]/g,'_').slice(0,100)||'artwork';
  return {metadata:AssetMetadataSchema.parse({version:1,id:'asset-'+hash,ownerId,name,mime:output.mime,width:output.width,height:output.height,bytes:blob.size,createdAt:new Date().toISOString()}),blob};
 }finally{bitmap.close();}
}
export async function validateStoredArtwork(input:LocalArtwork,ownerId:string){
 const meta=AssetMetadataSchema.parse(input.metadata);if(meta.ownerId!==ownerId)throw new Error('Asset belongs to another owner.');
 if(!(input.blob instanceof Blob)||input.blob.size!==meta.bytes||input.blob.type!==meta.mime)throw new Error('Invalid stored asset.');
 const bytes=new Uint8Array(await input.blob.arrayBuffer()),info=inspectImage(bytes);
 if(info.width!==meta.width||info.height!==meta.height||info.mime!==meta.mime)throw new Error('Stored asset metadata does not match its image.');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');if(meta.id!=='asset-'+hash)throw new Error('Stored asset integrity check failed.');
 return {metadata:meta,blob:input.blob,...(input.preparation!==undefined?{preparation:validatePreparation(input.preparation,meta)}:{})};
}
