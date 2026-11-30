import {z} from 'zod';
import {LocalAssetSchema,MOODS,ACTIONS,EFFECTS} from './assets';
const text=(max:number)=>z.string().min(1).max(max).refine(s=>!!s.trim()&&!/[<>\x00-\x08\x0b\x0c\x0e-\x1f]|(?:javascript|data|vbscript)\s*:/i.test(s),'Plain text required');
const positive=z.number().int().positive().max(16384);
const coordinate=z.number().int().min(0).max(16384);
const PortraitSchema=z.object({asset:LocalAssetSchema,width:positive,height:positive,crop:z.object({x:coordinate,y:coordinate,width:positive,height:positive}).strict()}).strict().superRefine((p,c)=>{
 if(p.crop.x+p.crop.width>p.width||p.crop.y+p.crop.height>p.height)c.addIssue({code:'custom',message:'Crop outside portrait'});
 if(p.width!==1774||p.height!==887)c.addIssue({code:'custom',message:'Asset dimensions do not match approved atlas'});
});
export const CharacterDefinitionSchema=z.object({
 schemaVersion:z.literal(1),id:z.string().regex(/^[a-z][a-z0-9-]{0,63}$/),revision:z.number().int().positive().max(Number.MAX_SAFE_INTEGER),legacyId:z.number().int().min(0).max(3).optional(),
 name:text(80),description:text(500),locale:z.literal('es-VE'),portrait:PortraitSchema,
 animations:z.object({moods:z.array(z.enum(MOODS)).min(1).max(5),actions:z.array(z.enum(ACTIONS)).min(1).max(2)}).strict(),
 dialogue:z.object({slam:z.array(text(280)).min(1).max(64),pass:z.array(text(280)).min(1).max(64),win:z.array(text(280)).min(1).max(64),levels:z.object({
 '1':z.object({slam:z.array(text(280)).max(64),pass:z.array(text(280)).max(64)}).strict(),
 '2':z.object({slam:z.array(text(280)).max(64),pass:z.array(text(280)).max(64)}).strict(),
 '3':z.object({slam:z.array(text(280)).max(64),pass:z.array(text(280)).max(64)}).strict()
 }).strict().optional()}).strict(),
 voice:z.object({kind:z.literal('browser-speech'),language:z.literal('es-VE'),selection:z.literal('spanish-ve-mx-co-then-spanish'),rate:z.number().min(0.1).max(10),pitch:z.number().min(0).max(2),volume:z.number().min(0).max(1)}).strict(),
 effects:z.array(z.enum(EFFECTS)).min(1).max(3),
 provenance:z.object({source:text(500).optional(),license:text(200).optional(),approval:text(200).optional()}).strict().optional()
}).strict();
export type CharacterDefinition=z.infer<typeof CharacterDefinitionSchema>;
export const LEGACY_IDS=['showman','jefa','vocero','mandamas'] as const;
export const CharacterCatalogSchema=z.array(CharacterDefinitionSchema).min(1).max(256).superRefine((items,ctx)=>{
 const ids=new Set<string>(),legacy=new Set<number>();
 for(const item of items){if(ids.has(item.id))ctx.addIssue({code:'custom',message:'Duplicate character ID'});ids.add(item.id);
 if(item.legacyId!==undefined){if(legacy.has(item.legacyId)||LEGACY_IDS[item.legacyId]!==item.id)ctx.addIssue({code:'custom',message:'Invalid or duplicate legacy mapping'});legacy.add(item.legacyId);}
 else if((LEGACY_IDS as readonly string[]).includes(item.id))ctx.addIssue({code:'custom',message:'Reserved legacy ID requires its immutable mapping'});
 }
});
// Editor workflow metadata never enters published definitions or room state.
export const CharacterDraftSchema=z.object({draftId:text(80),ownerId:text(200),updatedAt:z.string().datetime(),status:z.literal('draft'),sourceRevision:z.number().int().positive(),definition:CharacterDefinitionSchema}).strict();
export type CharacterDraft=z.infer<typeof CharacterDraftSchema>;
