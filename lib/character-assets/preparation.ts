import {z} from 'zod';
import {MAX_IMAGE_EDGE,MAX_IMAGE_PIXELS,type AssetMetadata} from './validation';
const integer=z.number().int().min(0).max(MAX_IMAGE_EDGE);
export const PreparationSchema=z.object({version:z.literal(1),assetId:z.string().regex(/^asset-[a-f0-9]{64}$/),crop:z.object({x:integer,y:integer,width:integer.min(1),height:integer.min(1)}).strict(),output:z.object({width:integer.min(1),height:integer.min(1),lockAspect:z.boolean(),transparentPadding:z.boolean(),padding:integer}).strict()}).strict();
export type Preparation=z.infer<typeof PreparationSchema>;
export type Crop=Preparation['crop'];
export type Point={x:number;y:number};
export function defaultPreparation(asset:AssetMetadata):Preparation{return {version:1,assetId:asset.id,crop:{x:0,y:0,width:asset.width,height:asset.height},output:{width:asset.width,height:asset.height,lockAspect:true,transparentPadding:false,padding:0}};}
export function validatePreparation(value:unknown,asset:Pick<AssetMetadata,'id'|'width'|'height'>):Preparation{
 const p=PreparationSchema.parse(value);if(p.assetId!==asset.id)throw new Error('Crop settings belong to another image.');
 if(p.crop.x+p.crop.width>asset.width||p.crop.y+p.crop.height>asset.height)throw new Error('Crop must stay inside the source image.');
 if(p.output.width*p.output.height>MAX_IMAGE_PIXELS)throw new Error('Output exceeds 16 megapixels.');
 if(p.output.padding*2>=Math.min(p.output.width,p.output.height))throw new Error('Padding leaves no room for artwork.');
 if(!p.output.transparentPadding){if(p.output.padding!==0)throw new Error('Enable transparent padding to add canvas margins.');
  if(!aspectMatches(p.crop,p.output))throw new Error('Output must match crop aspect ratio, or explicitly enable transparent padding.');
 }
 return p;
}
export function aspectMatches(crop:Pick<Crop,'width'|'height'>,out:{width:number;height:number}){
 return Math.abs(out.height-out.width*crop.height/crop.width)<=0.5+1e-9||Math.abs(out.width-out.height*crop.width/crop.height)<=0.5+1e-9;
}
export function lockedOutput(crop:Pick<Crop,'width'|'height'>,axis:'width'|'height',value:number){
 if(!Number.isInteger(value)||value<1||value>MAX_IMAGE_EDGE)throw new Error('Output dimensions must be integers from 1 to 4096.');
 const result=axis==='width'?{width:value,height:Math.max(1,Math.round(value*crop.height/crop.width))}:{width:Math.max(1,Math.round(value*crop.width/crop.height)),height:value};
 if(result.width>MAX_IMAGE_EDGE||result.height>MAX_IMAGE_EDGE)throw new Error('Locked aspect ratio exceeds the maximum output dimension.');return result;
}
export function destination(p:Preparation){
 const {width,height,padding,transparentPadding}=p.output;
 if(!transparentPadding)return {x:0,y:0,width,height,scaleX:width/p.crop.width,scaleY:height/p.crop.height};
 const availableW=width-2*padding,availableH=height-2*padding,scale=Math.min(availableW/p.crop.width,availableH/p.crop.height);
 const w=Math.max(1,Math.round(p.crop.width*scale)),h=Math.max(1,Math.round(p.crop.height*scale));
 return {x:Math.floor((width-w)/2),y:Math.floor((height-h)/2),width:w,height:h,scaleX:w/p.crop.width,scaleY:h/p.crop.height};
}
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
export function pointFromClient(client:Point,rect:{left:number;top:number;width:number;height:number},source:{width:number;height:number}):Point{
 if(rect.width<=0||rect.height<=0)throw new Error('Crop surface has no size.');return {x:clamp(Math.round((client.x-rect.left)*source.width/rect.width),0,source.width),y:clamp(Math.round((client.y-rect.top)*source.height/rect.height),0,source.height)};
}
export function cropFromPoints(a:Point,b:Point,source:{width:number;height:number}):Crop{
 const x=clamp(Math.min(a.x,b.x),0,source.width-1),y=clamp(Math.min(a.y,b.y),0,source.height-1);
 return {x,y,width:clamp(Math.abs(b.x-a.x),1,source.width-x),height:clamp(Math.abs(b.y-a.y),1,source.height-y)};
}
export function moveCrop(crop:Crop,delta:Point,source:{width:number;height:number}):Crop{return {...crop,x:clamp(crop.x+delta.x,0,source.width-crop.width),y:clamp(crop.y+delta.y,0,source.height-crop.height)};}
export function alphaSummary(data:Uint8ClampedArray,width:number,height:number){
 if(data.length!==width*height*4||width<1||height<1)throw new Error('Invalid pixel data.');let transparent=0,partial=0,edgeTransparent=0,edgePartial=0;
 for(let i=0;i<width*height;i++){const alpha=data[i*4+3],x=i%width,y=Math.floor(i/width),edge=x===0||y===0||x===width-1||y===height-1;if(alpha===0){transparent++;if(edge)edgeTransparent++;}else if(alpha<255){partial++;if(edge)edgePartial++;}}
 return {transparent,partial,opaque:width*height-transparent-partial,edgeTransparent,edgePartial};
}
/** Encoded alpha capability is separate from whether decoded pixels are nonopaque. */
export function hasEncodedAlpha(bytes:Uint8Array){
 if(bytes[0]===137){if(bytes[25]===4||bytes[25]===6)return true;const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);for(let o=8;o+12<=bytes.length;){const n=view.getUint32(o);if(String.fromCharCode(...bytes.subarray(o+4,o+8))==='tRNS')return true;o+=n+12;}return false;}
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);for(let o=12;o+8<=bytes.length;){const tag=String.fromCharCode(...bytes.subarray(o,o+4)),n=view.getUint32(o+4,true);if(tag==='ALPH'||tag==='VP8X'&&(bytes[o+8]&16)!==0||tag==='VP8L'&&(bytes[o+12]&16)!==0)return true;o+=8+n+n%2;}return false;
}
