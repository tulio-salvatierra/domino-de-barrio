import type {Preparation} from './preparation';
import {z} from 'zod';
export const MAX_IMAGE_BYTES=8*1024*1024;
export const MAX_IMAGE_EDGE=4096;
export const MAX_IMAGE_PIXELS=16*1024*1024;
export const MAX_ASSETS=24;
export const MAX_LIBRARY_BYTES=64*1024*1024;
export type ImageInfo={mime:'image/png'|'image/webp';width:number;height:number};
const ascii=(a:Uint8Array,start:number,length:number)=>String.fromCharCode(...a.subarray(start,start+length));
function dimensions(width:number,height:number){if(width<1||height<1||width>MAX_IMAGE_EDGE||height>MAX_IMAGE_EDGE||width*height>MAX_IMAGE_PIXELS)throw new Error('Image dimensions must be 1–4096 pixels per edge, at most 16 megapixels.');}
/** Inspect encoded dimensions before decoding, and reject animation/unsupported containers. */
export function inspectImage(bytes:Uint8Array,byteLimit=MAX_IMAGE_BYTES):ImageInfo{
 if(byteLimit>64*1024*1024||byteLimit<1)throw new Error('Invalid image allocation limit.');
 if(bytes.length<20||bytes.length>byteLimit)throw new Error('Image must be a nonempty PNG/WebP, at most 8 MiB.');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if([137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n)){
  let offset=8,width=0,height=0,ended=false,hasData=false;
  while(offset+12<=bytes.length){const size=view.getUint32(offset),tag=ascii(bytes,offset+4,4);if(size>bytes.length-offset-12)throw new Error('Truncated PNG chunk.');
   if(offset===8){if(tag!=='IHDR'||size!==13)throw new Error('Invalid PNG header.');width=view.getUint32(offset+8);height=view.getUint32(offset+12);dimensions(width,height);}
   else if(tag==='IHDR')throw new Error('Duplicate PNG header.');
   if(['acTL','fcTL','fdAT'].includes(tag))throw new Error('Animated PNG is not supported in CB-004A.');
   if(tag==='IDAT')hasData=true;
   offset+=size+12;if(tag==='IEND'){if(size!==0||offset!==bytes.length)throw new Error('Invalid PNG end.');ended=true;break;}
  }
  if(!ended||!hasData)throw new Error('Incomplete PNG image.');return {mime:'image/png',width,height};
 }
 if(ascii(bytes,0,4)==='RIFF'&&ascii(bytes,8,4)==='WEBP'){
  if(view.getUint32(4,true)+8!==bytes.length)throw new Error('Invalid WebP container length.');
  let offset=12,width=0,height=0,extended: {width:number;height:number}|null=null,frames=0;
  while(offset+8<=bytes.length){const tag=ascii(bytes,offset,4),size=view.getUint32(offset+4,true),start=offset+8;if(size>bytes.length-start)throw new Error('Truncated WebP chunk.');
   if(tag==='ANIM'||tag==='ANMF')throw new Error('Animated WebP is not supported in CB-004A.');
   if(tag==='VP8X'){if(size!==10||extended)throw new Error('Invalid WebP extended header.');if(bytes[start]&2)throw new Error('Animated WebP is not supported in CB-004A.');extended={width:1+bytes[start+4]+(bytes[start+5]<<8)+(bytes[start+6]<<16),height:1+bytes[start+7]+(bytes[start+8]<<8)+(bytes[start+9]<<16)};dimensions(extended.width,extended.height);}
   if(tag==='VP8 '){if(size<10||ascii(bytes,start+3,3)!=='\x9d\x01\x2a')throw new Error('Invalid WebP frame.');width=view.getUint16(start+6,true)&16383;height=view.getUint16(start+8,true)&16383;frames++;}
   if(tag==='VP8L'){if(size<5||bytes[start]!==47)throw new Error('Invalid WebP lossless frame.');width=1+bytes[start+1]+((bytes[start+2]&63)<<8);height=1+(bytes[start+2]>>6)+(bytes[start+3]<<2)+((bytes[start+4]&15)<<10);frames++;}
   offset=start+size+(size%2);
  }
  if(offset!==bytes.length||frames!==1)throw new Error('WebP must contain one complete image.');dimensions(width,height);
  if(extended&&(extended.width!==width||extended.height!==height))throw new Error('WebP dimensions do not match.');return {mime:'image/webp',width,height};
 }
 throw new Error('Only PNG and WebP raster files are supported. SVG, GIF, and remote URLs are not accepted.');
}
export function validateFile(file:{name:string;type:string;size:number},bytes:Uint8Array){
 if(file.size!==bytes.length||file.size>MAX_IMAGE_BYTES)throw new Error('Invalid file size.');
 const info=inspectImage(bytes),extension=info.mime==='image/png'?/\.png$/i:/\.webp$/i;
 if(!extension.test(file.name)||file.type!==info.mime)throw new Error('Filename, MIME type, and encoded image format must agree.');return info;
}
export const AssetMetadataSchema=z.object({
 version:z.literal(1),id:z.string().regex(/^asset-[a-f0-9]{64}$/),ownerId:z.string().min(1).max(200),name:z.string().min(1).max(100).regex(/^[^<>\x00-\x1f]+$/),mime:z.enum(['image/png','image/webp']),width:z.number().int().min(1).max(MAX_IMAGE_EDGE),height:z.number().int().min(1).max(MAX_IMAGE_EDGE),bytes:z.number().int().positive().max(MAX_IMAGE_BYTES),createdAt:z.string().datetime()
}).strict().refine(a=>a.width*a.height<=MAX_IMAGE_PIXELS,'Too many pixels');
export type AssetMetadata=z.infer<typeof AssetMetadataSchema>;
export type LocalArtwork={metadata:AssetMetadata;blob:Blob;preparation?:Preparation};
export function libraryCanAdd(existing:AssetMetadata[],next:AssetMetadata){
 if(existing.some(a=>a.id===next.id))return;
 if(existing.length>=MAX_ASSETS||existing.reduce((n,a)=>n+a.bytes,0)+next.bytes>MAX_LIBRARY_BYTES)throw new Error('Local library is full (24 images / 64 MiB). Remove an unused image first.');
}
