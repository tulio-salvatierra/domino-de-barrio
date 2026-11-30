import {createDraft,loadDrafts,saveDrafts,type DraftStorage} from '../characters/drafts';
import {z} from 'zod';
import {CHARACTERS} from '../characters/catalog';
import {CharacterDefinitionSchema,LEGACY_IDS,type CharacterDefinition} from '../characters/schema';
import bundled from './bundled.json';
const plain=z.string().min(1).max(500).refine(s=>!/[<>\x00-\x08]|(?:javascript|data|vbscript)\s*:/i.test(s));
const Candidate=z.object({id:z.string().regex(/^[a-z0-9_]+$/),text:plain,candidateLegacyBucket:z.enum(['slam','pass','win']).nullable(),requiresNewEventSupport:z.boolean(),sourceTrigger:plain}).passthrough();
const Proposal=z.object({format:z.literal('ddb-character-proposal-v1'),characterId:z.enum(LEGACY_IDS),legacyIndex:z.number().int().min(0).max(3),approvedChanges:z.object({}).strict(),identityProposals:z.object({name:plain,description:plain}).passthrough(),dialogueCandidates:z.array(Candidate).max(64),creativeDirection:plain}).passthrough();
export type ResearchProposal=z.infer<typeof Proposal>;
export const allowedResearchPaths=Object.keys(bundled.files).sort();
export function parseResearch(input:unknown){
 const pack=z.object({version:z.literal(1),files:z.record(z.string())}).strict().parse(input);
 if(new TextEncoder().encode(JSON.stringify(pack)).length>2*1024*1024)throw new Error('Research exceeds 2 MiB.');
 const paths=Object.keys(pack.files).sort();if(JSON.stringify(paths)!==JSON.stringify(allowedResearchPaths))throw new Error('Unknown or missing research files.');
 const proposals=LEGACY_IDS.map((id,index)=>{const p=Proposal.parse(JSON.parse(pack.files['character-builder/proposals/'+id+'.json']));if(p.characterId!==id||p.legacyIndex!==index)throw new Error('Conflicting character identity.');const ids=new Set<string>();for(const line of p.dialogueCandidates){if(ids.has(line.id)||!line.id.startsWith(id+'_'))throw new Error('Conflicting phrase identity.');ids.add(line.id);}return p;});
 return {proposals,files:pack.files};
}
export function adoptResearch(base:CharacterDefinition,proposal:ResearchProposal,fields:string[]){
 if(base.id!==proposal.characterId||base.legacyId!==proposal.legacyIndex)throw new Error('Research target mismatch.');
 const next=structuredClone(base);const seen=new Set(fields);if(seen.size!==fields.length)throw new Error('Duplicate selection.');
 for(const field of fields){if(field==='name'||field==='description')next[field]=proposal.identityProposals[field];else{const c=proposal.dialogueCandidates.find(c=>c.id===field);if(!c||!c.candidateLegacyBucket||c.requiresNewEventSupport)throw new Error('Unsupported research field.');if(!next.dialogue[c.candidateLegacyBucket].includes(c.text))next.dialogue[c.candidateLegacyBucket].push(c.text);}}
 return CharacterDefinitionSchema.parse(next);
}
export function bundledResearch(){return parseResearch(bundled);}
// All Markdown stays inert text. No eval, remote assets, or automatic field adoption.
export function currentResearchBase(id:string){return CHARACTERS.find(c=>c.id===id)!;}

/** Explicit owner adoption: one atomic write through the existing draft adapter. */
export function storeSelectedResearch(storage:DraftStorage,ownerId:string,base:CharacterDefinition,proposal:ResearchProposal,fields:string[]){
 if(!fields.length)throw new Error('Select specific supported research fields first.');
 const draft=createDraft(adoptResearch(base,proposal,fields),ownerId);
 saveDrafts(storage,ownerId,[...loadDrafts(storage,ownerId),draft]);return draft;
}
