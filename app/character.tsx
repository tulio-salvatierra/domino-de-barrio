import {useId} from 'react';
import type {CharacterDefinition} from '../lib/characters/schema';
import {resolveLegacyRevision,type CharacterRevision} from '../lib/characters/revisions';
import {portraitCharacter} from '../lib/characters/legacy';
export type Mood='idle'|'thinking'|'confident'|'happy'|'frustrated';
/** Shared approved atlas; preserve each character's original unequal crop. */
export default function Character({seat,mood='idle',action=null,revision}:{seat:number;mood?:Mood;action?:'place'|'slam'|null;revision?:CharacterRevision}){
 return <CharacterPortrait definition={revision?resolveLegacyRevision(seat,revision):portraitCharacter(seat)} mood={mood} action={action}/>;
}
export type PortraitPreviewArtwork={url:string;width:number;height:number};
export function CharacterPortrait({definition,mood='idle',action=null,previewArtwork}:{definition:CharacterDefinition;mood?:Mood;action?:'place'|'slam'|null;previewArtwork?:PortraitPreviewArtwork}){
 const clip=useId();
 // Workshop-only decoded local image; runtime definitions keep their strict asset allowlist.
 if(previewArtwork&&(!previewArtwork.url.startsWith('blob:')||!Number.isInteger(previewArtwork.width)||!Number.isInteger(previewArtwork.height)||previewArtwork.width<1||previewArtwork.height<1||previewArtwork.width>4096||previewArtwork.height>4096))throw new Error('Invalid local artwork preview.');
 const portrait=previewArtwork?{asset:previewArtwork.url,width:previewArtwork.width,height:previewArtwork.height,crop:{x:0,y:0,width:previewArtwork.width,height:previewArtwork.height}}:definition.portrait;const {x,y,width,height}=portrait.crop;
 return <span aria-hidden="true" className={'portrait character seated-character rendered-character mood-'+mood+(action?' character-'+action:'')}>
  <svg className="cast-sprite" viewBox={`${x} ${y} ${width} ${height}`} preserveAspectRatio="xMidYMax meet"><defs><clipPath id={clip}><rect x={x} y={y} width={width} height={height}/></clipPath></defs><image href={portrait.asset} width={portrait.width} height={portrait.height} clipPath={`url(#${clip})`}/></svg>
  {mood==='thinking'&&<span className="cast-thought">···</span>}
  {(mood==='confident'||action==='slam')&&<span className="cast-aura">✦</span>}
  {action&&<span className="cast-drop-tile"><i/><i/></span>}
 </span>;
}
