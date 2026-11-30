'use client';
import {useState} from 'react';
import {exportPortable,importPortable} from '../../lib/character-assets/portable';
import {listArtwork} from '../../lib/character-assets/storage';
import {validateAssignment} from '../../lib/character-assets/sprites';
import {defaultPreparation} from '../../lib/character-assets/preparation';
import {persistPortable} from '../../lib/character-assets/package-storage';
import {assignmentKey} from '../../lib/character-assets/sprites';
import {prepareRevisionCandidate} from '../../lib/characters/revisions';
import type {CharacterDraft} from '../../lib/characters/schema';
export default function PortableControls({ownerId,current,onImported}:{ownerId:string;current:CharacterDraft|null;onImported:(d:CharacterDraft)=>void}){
 const [error,setError]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 async function download(release=false){if(!current)return;setBusy(true);try{const raw=localStorage.getItem(assignmentKey(ownerId,current.draftId)),assets=await listArtwork(ownerId),assigned=raw?JSON.parse(raw):undefined,asset=assets.find(a=>a.metadata.id===assigned?.assetId);if(assigned&&!asset)throw new Error('Assigned artwork missing.');const assignment=assigned&&asset?validateAssignment(assigned,asset,asset.preparation??defaultPreparation(asset.metadata),current.draftId):undefined;const candidate=release?prepareRevisionCandidate(current,ownerId):undefined;const portable=await exportPortable(current,ownerId,asset?{...asset,preparation:asset.preparation??defaultPreparation(asset.metadata)}:undefined,assignment),text=release?JSON.stringify({...candidate,portable:JSON.parse(portable)},null,2):portable,url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=current.definition.id+(release?'.release-candidate':'.portable')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),0);setError('');setMessage(release?'Release candidate exported for review. Public deployment is unchanged.':'Portable package exported with draft, image, crop and animation.');}catch(e){setError(String(e));}finally{setBusy(false);}}
 async function upload(file:File|undefined){if(!file)return;setBusy(true);try{if(file.size>13*1024*1024)throw new Error('Package exceeds 13 MiB.');const pack=await importPortable(await file.text(),ownerId),draft=await persistPortable(pack,ownerId,localStorage);setError('');setMessage('Portable draft saved locally.');try{onImported(draft);}catch(e){setError('Package was saved, but the editor view could not refresh: '+String(e));}}catch(e){setError(String(e));}finally{setBusy(false);}}

 return <section className="studio-assets"><h2>Portable character packages & release preparation</h2><label>Import portable package<input type="file" accept=".json" disabled={busy} onChange={e=>{void upload(e.target.files?.[0]);e.target.value='';}}/></label><button disabled={!current||busy} onClick={()=>void download()}>Export draft + artwork + animation</button><button disabled={!current||busy} onClick={()=>void download(true)}>Prepare release candidate</button><p>Release candidates include a proposed immutable revision and portable backup. They require review and do not activate characters or change existing matches.</p>{error&&<p role="alert">{error}</p>}<p role="status">{message}</p></section>;
}
