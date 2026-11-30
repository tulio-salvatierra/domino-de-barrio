import test from 'node:test';
import assert from 'node:assert/strict';
import {deflateSync,inflateSync} from 'node:zlib';
import {moduleURL} from './load-ts.mjs';
const {defaultPreparation,validatePreparation,lockedOutput,destination,pointFromClient,cropFromPoints,moveCrop,alphaSummary,hasEncodedAlpha}=await import(moduleURL('../lib/character-assets/preparation.ts'));
const {drawPreparation,decodeArtwork,exportPreparedPNG}=await import(moduleURL('../lib/character-assets/export.ts'));
const meta={version:1,id:'asset-'+'a'.repeat(64),ownerId:'owner',name:'original.png',mime:'image/png',width:100,height:80,bytes:100,createdAt:new Date().toISOString()};
test('crop drag geometry, reverse selection, movement and coordinate scaling stay in bounds',()=>{
 assert.deepEqual(pointFromClient({x:250,y:120},{left:50,top:20,width:400,height:200},{width:100,height:80}),{x:50,y:40});assert.deepEqual(pointFromClient({x:-1,y:999},{left:0,top:0,width:100,height:80},meta),{x:0,y:80});assert.throws(()=>pointFromClient({x:0,y:0},{left:0,top:0,width:0,height:1},meta));
 assert.deepEqual(cropFromPoints({x:70,y:60},{x:10,y:20},meta),{x:10,y:20,width:60,height:40});assert.deepEqual(cropFromPoints({x:100,y:80},{x:100,y:80},meta),{x:99,y:79,width:1,height:1});assert.deepEqual(moveCrop({x:10,y:10,width:30,height:20},{x:999,y:-99},meta),{x:70,y:0,width:30,height:20});
 for(let x=-10;x<=110;x+=5)for(let y=-10;y<=90;y+=5){const crop=cropFromPoints({x:25,y:25},{x,y},meta);assert.ok(crop.x>=0&&crop.y>=0&&crop.x+crop.width<=100&&crop.y+crop.height<=80);}
});
test('output aspect lock preserves ratio within pixel rounding and rejects excessive allocation',()=>{
 assert.deepEqual(lockedOutput({width:400,height:200},'width',300),{width:300,height:150});assert.deepEqual(lockedOutput({width:3,height:2},'height',101),{width:152,height:101});assert.throws(()=>lockedOutput({width:4096,height:1},'height',4096));assert.throws(()=>lockedOutput(meta,'width',0));assert.throws(()=>lockedOutput(meta,'width',1.5));
});
test('preparation validation rejects invalid crop, dimensions, owner asset references and silent padding',()=>{
 const base=defaultPreparation(meta);assert.deepEqual(validatePreparation(base,meta),base);
 for(const mutate of [p=>p.crop.width=0,p=>p.crop.x=-1,p=>p.crop.x=99,p=>p.output.width=4097,p=>p.output.height=NaN,p=>p.output.width=1.5,p=>p.assetId='asset-'+'b'.repeat(64),p=>p.output.padding=1,p=>p.output.height=79,p=>p.version=2]){const p=structuredClone(base);mutate(p);assert.throws(()=>validatePreparation(p,meta));}
 const p=structuredClone(base);p.output.transparentPadding=true;p.output.padding=40;assert.throws(()=>validatePreparation(p,meta),/no room/);
});
test('explicit padding uses centered aspect-preserving contain layout; opaque default fills canvas',()=>{
 const p=defaultPreparation(meta);assert.deepEqual(destination(p),{x:0,y:0,width:100,height:80,scaleX:1,scaleY:1});p.crop={x:0,y:0,width:100,height:50};p.output={width:200,height:200,lockAspect:false,transparentPadding:true,padding:20};validatePreparation(p,meta);assert.deepEqual(destination(p),{x:20,y:60,width:160,height:80,scaleX:1.6,scaleY:1.6});
});
test('preparation metadata round-trips separately from source bytes',()=>{
 const p=defaultPreparation(meta);p.crop={x:4,y:6,width:60,height:40};Object.assign(p.output,{width:120,height:80});const before=JSON.stringify(meta);assert.deepEqual(validatePreparation(JSON.parse(JSON.stringify(p)),meta),p);assert.equal(JSON.stringify(meta),before);
});
test('alpha inspection distinguishes fully opaque, fully transparent and partial-alpha perimeter pixels',()=>{
 const pixels=new Uint8ClampedArray([1,2,3,255,1,2,3,0,1,2,3,128,1,2,3,255]);assert.deepEqual(alphaSummary(pixels,2,2),{transparent:1,partial:1,opaque:2,edgeTransparent:1,edgePartial:1});assert.throws(()=>alphaSummary(pixels,3,3));
 const p=new Uint8Array(33);p[0]=137;p[25]=6;assert.equal(hasEncodedAlpha(p),true);p[25]=2;assert.equal(hasEncodedAlpha(p),false);
});
function crc32(data){let crc=0xffffffff;for(const b of data){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;}
function chunk(tag,data){const type=Buffer.from(tag),out=Buffer.alloc(12+data.length);out.writeUInt32BE(data.length);type.copy(out,4);Buffer.from(data).copy(out,8);out.writeUInt32BE(crc32(Buffer.concat([type,Buffer.from(data)])),8+data.length);return out;}
function encodePNG(width,height,pixels){const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(width);ihdr.writeUInt32BE(height,4);ihdr[8]=8;ihdr[9]=6;const rows=Buffer.alloc(height*(width*4+1));for(let y=0;y<height;y++)Buffer.from(pixels.subarray(y*width*4,(y+1)*width*4)).copy(rows,y*(width*4+1)+1);return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]);}
async function artwork(pixels,width=2,height=2){const bytes=encodePNG(width,height,pixels),hash=Buffer.from(await crypto.subtle.digest('SHA-256',bytes)).toString('hex');return {metadata:{...meta,id:'asset-'+hash,width,height,bytes:bytes.length},blob:new Blob([bytes],{type:'image/png'})};}
function softwareCanvas(){let w=0,h=0,pixels=new Uint8ClampedArray();const ctx={imageSmoothingEnabled:true,clearRect(){pixels=new Uint8ClampedArray(w*h*4);},drawImage(src,...args){const [sx,sy,sw,sh,dx,dy,dw,dh]=args.length===2?[0,0,src.width,src.height,args[0],args[1],src.width,src.height]:args;if(pixels.length!==w*h*4)pixels=new Uint8ClampedArray(w*h*4);for(let y=0;y<dh;y++)for(let x=0;x<dw;x++){const source=((sy+Math.min(sh-1,Math.floor(y*sh/dh)))*src.width+sx+Math.min(sw-1,Math.floor(x*sw/dw)))*4,index=((dy+y)*w+dx+x)*4;pixels.set(src.pixels.subarray(source,source+4),index);}},getImageData(){return {data:pixels};}};return {set width(n){w=n;},get width(){return w;},set height(n){h=n;},get height(){return h;},getContext:()=>ctx,toBlob(cb){cb(new Blob([encodePNG(w,h,pixels)],{type:'image/png'}));},pixels:()=>pixels};}
const colors=new Uint8ClampedArray([255,0,0,255,0,255,0,0,0,0,255,128,255,255,255,255]);
test('drawing preserves source alpha, crop pixels, nearest scaling and explicit transparent padding',async()=>{
 const a=await artwork(colors),bitmap={width:2,height:2,pixels:colors};const p=defaultPreparation(a.metadata),canvas=softwareCanvas();drawPreparation(canvas,bitmap,p,a);assert.deepEqual(canvas.pixels(),colors);
 p.crop={x:1,y:0,width:1,height:2};p.output={width:2,height:4,lockAspect:true,transparentPadding:false,padding:0};drawPreparation(canvas,bitmap,p,a);assert.deepEqual(Array.from(canvas.pixels().filter((_,i)=>i%4===3)),[0,0,0,0,255,255,255,255]);
 p.crop={x:0,y:0,width:1,height:1};p.output={width:4,height:4,lockAspect:true,transparentPadding:false,padding:0};drawPreparation(canvas,bitmap,p,a);assert.ok(canvas.pixels().filter((_,i)=>i%4===3).every(n=>n===255));p.output.transparentPadding=true;p.output.padding=1;drawPreparation(canvas,bitmap,p,a);assert.equal(canvas.pixels().filter((_,i)=>i%4===3&&canvas.pixels()[i]===255).length,4);assert.equal(canvas.pixels()[3],0);
});
test('export pipeline emits requested PNG geometry and leaves source hash/bytes untouched',async()=>{
 const a=await artwork(colors),before=Buffer.from(await a.blob.arrayBuffer());let closed=0;globalThis.createImageBitmap=async()=>({width:2,height:2,pixels:colors,close(){closed++;}});globalThis.document={createElement:()=>softwareCanvas()};
 try{const p=defaultPreparation(a.metadata);p.crop={x:0,y:1,width:2,height:1};p.output={width:4,height:2,lockAspect:true,transparentPadding:false,padding:0};const blob=await exportPreparedPNG(a,'owner',p),bytes=Buffer.from(await blob.arrayBuffer());assert.equal(bytes.readUInt32BE(16),4);assert.equal(bytes.readUInt32BE(20),2);const idat=[];for(let o=8;o<bytes.length;){const n=bytes.readUInt32BE(o);if(bytes.toString('ascii',o+4,o+8)==='IDAT')idat.push(bytes.subarray(o+8,o+8+n));o+=12+n;}const rows=inflateSync(Buffer.concat(idat));assert.deepEqual(Array.from(rows.subarray(1,17)),[0,0,255,128,0,0,255,128,255,255,255,255,255,255,255,255]);assert.deepEqual(Buffer.from(await a.blob.arrayBuffer()),before);assert.equal(closed,1);
 const decoded=await decodeArtwork(a,'owner');assert.equal(decoded.summary.transparent,1);assert.equal(decoded.summary.partial,1);assert.equal(decoded.channel,true);decoded.bitmap.close();
 }finally{delete globalThis.createImageBitmap;delete globalThis.document;}
});
test('export rejects invalid dimensions before decode and surfaces taint/null/encoding failures',async()=>{
 const a=await artwork(colors),p=defaultPreparation(a.metadata);let decoded=0,closed=0;globalThis.createImageBitmap=async()=>{decoded++;return {width:2,height:2,pixels:colors,close(){closed++;}};};
 try{const bad=structuredClone(p);bad.output.width=5000;await assert.rejects(exportPreparedPNG(a,'owner',bad));assert.equal(decoded,0);
 globalThis.document={createElement:()=>{const c=softwareCanvas();c.toBlob=()=>{throw new Error('SecurityError');};return c;}};await assert.rejects(exportPreparedPNG(a,'owner',p),/security/);
 globalThis.document={createElement:()=>{const c=softwareCanvas();c.toBlob=cb=>cb(null);return c;}};await assert.rejects(exportPreparedPNG(a,'owner',p),/no image/);
 globalThis.document={createElement:()=>{const c=softwareCanvas();c.getContext=()=>null;return c;}};await assert.rejects(exportPreparedPNG(a,'owner',p),/unavailable/);assert.equal(closed,3);
 }finally{delete globalThis.createImageBitmap;delete globalThis.document;}
});
// Minimal IndexedDB API double: exercises adapter read/write/abort behavior, not browser persistence.
function indexedDBDouble(initial){let records=new Map(initial.map(r=>[r.key,structuredClone(r)]));return {records:()=>records,api:{open(){const request={};setTimeout(()=>{request.result={close(){},transaction(_name,mode){const local=new Map(Array.from(records,([k,v])=>[k,structuredClone(v)]));let pending=0,aborted=false;const tx={abort(){aborted=true;setTimeout(()=>tx.onabort?.(),0);},objectStore(){return {index(){return {getAll(owner){return queue(()=>Array.from(local.values()).filter(r=>r.ownerId===owner));}};},get(key){return queue(()=>local.get(key));},put(record){local.set(record.key,structuredClone(record));return queue(()=>record.key);},delete(key){local.delete(key);return queue(()=>undefined);}};}};
 function queue(fn){const req={};pending++;setTimeout(()=>{if(aborted)return;try{req.result=fn();req.onsuccess?.();}catch(e){req.error=e;req.onerror?.();tx.abort();}pending--;if(pending===0&&!aborted)setTimeout(()=>{if(!aborted){if(mode==='readwrite')records=local;tx.oncomplete?.();}},0);},0);return req;}return tx;}};request.onsuccess?.();},0);return request;}}};}
test('existing IndexedDB adapter saves and reloads preparation metadata without replacing source bytes',async()=>{
 const a=await artwork(colors),key='owner:'+a.metadata.id,storage=indexedDBDouble([{key,ownerId:'owner',...a}]);globalThis.indexedDB=storage.api;
 try{const {savePreparation,listArtwork,putArtwork}=await import(moduleURL('../lib/character-assets/storage.ts'));const p=defaultPreparation(a.metadata);p.crop={x:1,y:0,width:1,height:2};Object.assign(p.output,{width:1,height:2});const original=Buffer.from(await a.blob.arrayBuffer());await savePreparation(a.metadata.id,'owner',p);const loaded=await listArtwork('owner');assert.deepEqual(loaded[0].preparation,p);assert.deepEqual(Buffer.from(await loaded[0].blob.arrayBuffer()),original);assert.deepEqual(loaded[0].metadata,a.metadata);assert.deepEqual(await listArtwork('other'),[]);
 await putArtwork(a,'owner');assert.deepEqual((await listArtwork('owner'))[0].preparation,p);await assert.rejects(savePreparation(a.metadata.id,'other',p),/missing/);
 const invalid=structuredClone(p);invalid.crop.x=999;await assert.rejects(savePreparation(a.metadata.id,'owner',invalid));assert.deepEqual((await listArtwork('owner'))[0].preparation,p);
 }finally{delete globalThis.indexedDB;}
});
test('IndexedDB crop compare-and-save refuses a stale transaction baseline',async()=>{
 const a=await artwork(colors),storage=indexedDBDouble([{key:'owner:'+a.metadata.id,ownerId:'owner',...a}]);globalThis.indexedDB=storage.api;
 try{const {savePreparation,listArtwork}=await import(moduleURL('../lib/character-assets/storage.ts'));const original=defaultPreparation(a.metadata),next=structuredClone(original);next.output.width=4;next.output.height=4;await savePreparation(a.metadata.id,'owner',next,original);await assert.rejects(savePreparation(a.metadata.id,'owner',original,original),/changed/);assert.deepEqual((await listArtwork('owner'))[0].preparation,next);}finally{delete globalThis.indexedDB;}
});
