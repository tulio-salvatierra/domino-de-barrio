import {z} from 'zod';
import {MOODS,ACTIONS} from '../characters/assets';
import {PreparationSchema,validatePreparation, type Preparation} from './preparation';
import type {LocalArtwork} from './validation';
const Frame=z.object({x:z.number().int().min(0).max(4096),y:z.number().int().min(0).max(4096),width:z.number().int().min(1).max(4096),height:z.number().int().min(1).max(4096),duration:z.number().int().min(40).max(5000)}).strict();
export const SpriteSchema=z.object({version:z.literal(1),assetId:z.string().regex(/^asset-[a-f0-9]{64}$/),frames:z.array(Frame).min(1).max(64),loop:z.boolean(),trigger:z.enum([...MOODS,...ACTIONS])}).strict();
export type Sprite=z.infer<typeof SpriteSchema>;
export function validateSprite(value:unknown,width:number,height:number){if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>4096||height>4096)throw new Error('Invalid prepared image dimensions.');const s=SpriteSchema.parse(value);for(const f of s.frames)if(f.x+f.width>width||f.y+f.height>height)throw new Error('Frame is outside the prepared image.');return s;}
export function gridFrames(width:number,height:number,columns:number,rows:number,duration:number){if(!Number.isInteger(columns)||!Number.isInteger(rows)||columns<1||rows<1||columns*rows>64||width%columns||height%rows)throw new Error('Use a grid of at most 64 frames that divides the image dimensions.');const w=width/columns,h=height/rows;return Array.from({length:columns*rows},(_,i)=>({x:i%columns*w,y:Math.floor(i/columns)*h,width:w,height:h,duration}));}
export const AssignmentSchema=z.object({version:z.literal(1),draftId:z.string().min(1).max(80),assetId:z.string().regex(/^asset-[a-f0-9]{64}$/),sprite:SpriteSchema,animations:z.record(z.enum([...MOODS,...ACTIONS]),SpriteSchema).optional(),preparation:PreparationSchema.optional()}).strict();
export type Assignment=z.infer<typeof AssignmentSchema>;
export function validateAssignment(value:unknown,artwork:LocalArtwork,preparation:Preparation,expectedDraftId?:string){
 const a=AssignmentSchema.parse(value),p=validatePreparation(preparation,artwork.metadata);
 if(expectedDraftId!==undefined&&a.draftId!==expectedDraftId)throw new Error('Assignment belongs to another draft.');
 if(a.assetId!==artwork.metadata.id||a.sprite.assetId!==a.assetId)throw new Error('Artwork assignment mismatch.');
 if(a.preparation&&JSON.stringify(validatePreparation(a.preparation,artwork.metadata))!==JSON.stringify(p))throw new Error('Saved crop changed. Reassign animation after reviewing the prepared image.');
 validateSprite(a.sprite,p.output.width,p.output.height);
 if(a.animations&&(!a.animations[a.sprite.trigger]||JSON.stringify(a.animations[a.sprite.trigger])!==JSON.stringify(a.sprite)))throw new Error('Active animation must match its saved state.');
 for(const [trigger,clip] of Object.entries(a.animations??{})){if(!clip||clip.assetId!==a.assetId||clip.trigger!==trigger)throw new Error('Animation state or artwork mismatch.');validateSprite(clip,p.output.width,p.output.height);}
 return a;
}

export const assignmentKey=(owner:string,draft:string)=>'ddb-sprite-v1:'+owner+':'+draft;
/** Keep separately approved motion states in the same local draft assignment. */
export function assignAnimation(previous:Assignment|undefined,draftId:string,artwork:LocalArtwork,preparation:Preparation,sprite:Sprite){
 if(previous&&previous.draftId!==draftId)throw new Error('Previous assignment belongs to another draft.');
 const p=validatePreparation(preparation,artwork.metadata),sameSource=previous?.assetId===artwork.metadata.id&&(!previous.preparation||JSON.stringify(previous.preparation)===JSON.stringify(p));
 const animations=sameSource?{[previous!.sprite.trigger]:previous!.sprite,...previous!.animations}:{};
 animations[sprite.trigger]=sprite;
 return validateAssignment({version:1,draftId,assetId:artwork.metadata.id,sprite,animations,preparation:p},artwork,p,draftId);
}
