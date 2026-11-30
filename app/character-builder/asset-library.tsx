'use client';
import {withStudioWrite} from '../../lib/characters/coordination';
import {useEffect,useState} from 'react';
import {CHARACTERS} from '../../lib/characters/catalog';
import {CharacterPortrait} from '../character';
import CropWorkshop from './crop-workshop';
import {importArtwork} from '../../lib/character-assets/import';
import {listArtwork,putArtwork,deleteArtwork} from '../../lib/character-assets/storage';
import {MAX_IMAGE_BYTES,type LocalArtwork} from '../../lib/character-assets/validation';
export type ArtworkPreview={url:string;width:number;height:number};
export default function AssetLibrary({ownerId,onPreview}:{ownerId:string;onPreview:(asset:ArtworkPreview|null)=>void}){
 const [cropDirty,setCropDirty]=useState(false);
 function chooseAsset(id:string|null){if(id===selected)return;if(cropDirty&&!window.confirm('Discard unsaved crop and canvas settings?'))return;setCropDirty(false);setSelected(id);}
 const [assets,setAssets]=useState<LocalArtwork[]>([]),[urls,setUrls]=useState<Record<string,string>>({}),[selected,setSelected]=useState<string|null>(null),[busy,setBusy]=useState(false),[ready,setReady]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 useEffect(()=>{let active=true;listArtwork(ownerId).then(a=>{if(active){setAssets(a);setReady(true);}}).catch(e=>{if(active)setError('Local assets could not be loaded: '+String(e));});return()=>{active=false;};},[ownerId]);
 useEffect(()=>{const next=Object.fromEntries(assets.map(a=>[a.metadata.id,URL.createObjectURL(a.blob)]));setUrls(next);return()=>Object.values(next).forEach(url=>URL.revokeObjectURL(url));},[assets]);
 useEffect(()=>{const a=assets.find(a=>a.metadata.id===selected),url=selected?urls[selected]:null;onPreview(a&&url?{url,width:a.metadata.width,height:a.metadata.height}:null);},[selected,urls,assets,onPreview]);
 async function upload(file:File|undefined){if(!file)return;if(cropDirty&&!window.confirm('Discard unsaved crop settings and import another image?'))return;setError('');setMessage('');setBusy(true);try{
  if(file.size>MAX_IMAGE_BYTES)throw new Error('Image exceeds 8 MiB.');
  const a=await importArtwork(file,ownerId);await withStudioWrite(ownerId,()=>putArtwork(a,ownerId));setAssets(await listArtwork(ownerId));setSelected(a.metadata.id);setMessage('Image saved locally. Preview only; character draft is unchanged.');
 }catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}}
 async function remove(id:string){if(!window.confirm('Remove this local image? Export your original artwork elsewhere before deleting.'))return;setBusy(true);try{await withStudioWrite(ownerId,()=>deleteArtwork(id,ownerId));setAssets(await listArtwork(ownerId));if(selected===id)setSelected(null);setError('');setMessage('Local image removed.');}catch(e){setError(String(e));}finally{setBusy(false);}}
 return <section className="studio-assets"><h2>Artwork workshop</h2><p className="studio-note">Draft-only local assets · PNG / WebP · static images · up to 8 MiB and 4096 px per edge. Transparent pixels are preserved; backgrounds are not removed.</p>
 <label>Import artwork<input disabled={!ready||busy} type="file" accept=".png,.webp,image/png,image/webp" onChange={e=>{void upload(e.target.files?.[0]);e.target.value='';}}/></label>
 {busy&&<p role="status">Validating and saving image…</p>}{error&&<p className="studio-error" role="alert">{error}</p>}<p role="status">{message}</p>
 <div className="studio-asset-grid">{assets.map(a=><article key={a.metadata.id}><button disabled={busy} aria-pressed={selected===a.metadata.id} onClick={()=>chooseAsset(a.metadata.id)}>{urls[a.metadata.id]&&<img src={urls[a.metadata.id]} width={a.metadata.width} height={a.metadata.height} alt={a.metadata.name}/>}<strong>{a.metadata.name}</strong><small>{a.metadata.width} × {a.metadata.height} · {(a.metadata.bytes/1024).toFixed(0)} KiB</small></button><button disabled={busy} onClick={()=>void remove(a.metadata.id)}>Remove {a.metadata.name}</button></article>)}</div>
 {selected&&urls[selected]&&assets.find(a=>a.metadata.id===selected)&&<div className="studio-workshop-preview"><CharacterPortrait definition={CHARACTERS[0]} previewArtwork={{url:urls[selected],width:assets.find(a=>a.metadata.id===selected)!.metadata.width,height:assets.find(a=>a.metadata.id===selected)!.metadata.height}}/><p className="studio-note">Full-image preview through the shared portrait renderer. Select a character draft below to preview moods and actions with this artwork.</p></div>}
 {selected&&urls[selected]&&assets.find(a=>a.metadata.id===selected)&&<CropWorkshop key={selected} artwork={assets.find(a=>a.metadata.id===selected)!} url={urls[selected]} ownerId={ownerId} onDirty={setCropDirty} onSaved={preparation=>setAssets(previous=>previous.map(a=>a.metadata.id===selected?{...a,preparation}:a))}/>}
 <button disabled={!selected} onClick={()=>chooseAsset(null)}>Use draft atlas preview</button><p className="studio-note">{assets.length}/24 images · local to this browser and owner. Artwork is stored separately from draft JSON. Assign it in the sprite workshop, then export a portable package to back up the draft and image together.</p></section>;
}
