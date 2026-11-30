import {z} from 'zod';
export const MOODS=['idle','thinking','confident','happy','frustrated'] as const;
export const ACTIONS=['place','slam'] as const;
export const EFFECTS=['sparks','fire','thunder'] as const;
// Only repository-reviewed raster assets may be referenced by published definitions.
export const LocalAssetSchema=z.literal('/characters-v2.webp');
export const ATLAS={asset:'/characters-v2.webp' as const,width:1774,height:887};
export const LEGACY_CROPS=[{x:0,y:0,width:510,height:887},{x:510,y:0,width:389,height:887},{x:899,y:0,width:446,height:887},{x:1345,y:0,width:429,height:887}] as const;
