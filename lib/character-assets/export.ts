import {validateStoredArtwork} from './import';
import {inspectImage,type LocalArtwork} from './validation';
import {validatePreparation,destination,alphaSummary,hasEncodedAlpha,type Preparation} from './preparation';
export async function decodeArtwork(artwork:LocalArtwork,ownerId:string){
 const valid=await validateStoredArtwork(artwork,ownerId),bitmap=await createImageBitmap(valid.blob);
 try{if(bitmap.width!==valid.metadata.width||bitmap.height!==valid.metadata.height)throw new Error('Decoded image dimensions do not match.');
 const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas inspection is unavailable.');ctx.drawImage(bitmap,0,0);
 const summary=alphaSummary(ctx.getImageData(0,0,bitmap.width,bitmap.height).data,bitmap.width,bitmap.height),channel=hasEncodedAlpha(new Uint8Array(await valid.blob.arrayBuffer()));
 return {bitmap,summary,channel};
 }catch(e){bitmap.close();throw e;}
}
export function drawPreparation(canvas:HTMLCanvasElement,bitmap:ImageBitmap,preparation:Preparation,artwork:LocalArtwork){
 const p=validatePreparation(preparation,artwork.metadata);canvas.width=p.output.width;canvas.height=p.output.height;
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas export is unavailable.');
 ctx.clearRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingEnabled=false;const d=destination(p),c=p.crop;
 ctx.drawImage(bitmap,c.x,c.y,c.width,c.height,d.x,d.y,d.width,d.height);
}
export async function exportPreparedPNG(artwork:LocalArtwork,ownerId:string,preparation:Preparation):Promise<Blob>{
 // Validate geometry before any decode/allocation. Source is a validated local blob, never a URL.
 const p=validatePreparation(preparation,artwork.metadata),valid=await validateStoredArtwork(artwork,ownerId),bitmap=await createImageBitmap(valid.blob);
 try{if(bitmap.width!==valid.metadata.width||bitmap.height!==valid.metadata.height)throw new Error('Decoded image dimensions do not match.');
 const canvas=document.createElement('canvas');drawPreparation(canvas,bitmap,p,valid);
 const blob=await new Promise<Blob>((resolve,reject)=>{try{canvas.toBlob(b=>b?resolve(b):reject(new Error('PNG export returned no image.')),'image/png');}catch{reject(new Error('PNG export was blocked by the browser (canvas security or encoding failure).'));}});
 if(blob.type!=='image/png'||blob.size>64*1024*1024)throw new Error('PNG export is invalid or exceeds 64 MiB.');
 const info=inspectImage(new Uint8Array(await blob.arrayBuffer()),64*1024*1024);if(info.mime!=='image/png'||info.width!==p.output.width||info.height!==p.output.height)throw new Error('Export dimensions do not match the requested canvas.');return blob;
 }finally{bitmap.close();}
}
