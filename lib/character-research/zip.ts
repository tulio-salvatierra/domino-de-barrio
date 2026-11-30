import {parseResearch,allowedResearchPaths} from './import';
const limit=2*1024*1024;
function crc32(bytes:Uint8Array){let crc=0xffffffff;for(const b of bytes){crc^=b;for(let n=0;n<8;n++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;}
/** Bounded central-directory ZIP reader. No paths ever reach a filesystem. */
export async function readZip(bytes:Uint8Array){
 if(bytes.length>limit||bytes.length<22)throw new Error('ZIP exceeds 2 MiB or is truncated.');const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let end=-1;
 for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(v.getUint32(i,true)===0x06054b50){end=i;break;}
 if(end<0||v.getUint16(end+4,true)||v.getUint16(end+6,true)||end+22+v.getUint16(end+20,true)!==bytes.length)throw new Error('Invalid ZIP directory.');
 const count=v.getUint16(end+10,true),size=v.getUint32(end+12,true);let offset=v.getUint32(end+16,true),total=0;const start=offset,out:Record<string,Uint8Array>=Object.create(null);
 if(count>40||offset+size!==end)throw new Error('Unsupported ZIP structure.');
 for(let n=0;n<count;n++){
 if(offset+46>end||v.getUint32(offset,true)!==0x02014b50)throw new Error('Invalid ZIP entry.');
 const flags=v.getUint16(offset+8,true),method=v.getUint16(offset+10,true),crc=v.getUint32(offset+16,true),compressed=v.getUint32(offset+20,true),expanded=v.getUint32(offset+24,true),nameLen=v.getUint16(offset+28,true),extra=v.getUint16(offset+30,true),comment=v.getUint16(offset+32,true),local=v.getUint32(offset+42,true);
 const path=new TextDecoder('utf-8',{fatal:true}).decode(bytes.slice(offset+46,offset+46+nameLen));
 if(flags&1||![0,8].includes(method)||!path||path.startsWith('/')||path.includes('\\')||path.split('/').some(p=>p==='..'||p==='.')||path in out)throw new Error('Unsafe or duplicate ZIP path.');
 total+=expanded;if(total>limit||expanded>limit||local+30>start||v.getUint32(local,true)!==0x04034b50)throw new Error('ZIP allocation limit or header failure.');
 const dataStart=local+30+v.getUint16(local+26,true)+v.getUint16(local+28,true);if(dataStart+compressed>start)throw new Error('Truncated ZIP payload.');
 const raw=bytes.slice(dataStart,dataStart+compressed);let decoded=raw;
 if(method===8){const reader=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),chunks:Uint8Array[]=[];let length=0;try{while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>expanded||length>limit)throw new Error('ZIP expansion exceeds declaration.');chunks.push(value);}decoded=new Uint8Array(length);let cursor=0;for(const c of chunks){decoded.set(c,cursor);cursor+=c.length;}}finally{await reader.cancel();}}
 if(decoded.length!==expanded||crc32(decoded)!==crc)throw new Error('ZIP integrity check failed.');out[path]=decoded;offset+=46+nameLen+extra+comment;
 }
 if(offset!==end)throw new Error('ZIP directory size mismatch.');return out;
}
export async function researchFromZip(bytes:Uint8Array){let entries=await readZip(bytes);if(entries['domino-de-barrio-character-data-adapted.zip']){if(Object.keys(entries).some(k=>!['domino-de-barrio-character-data-adapted.zip','validate_character_pack.py','domino-character-validation.json','SITES-INTEGRATION-HANDOFF.md'].includes(k)))throw new Error('Unknown handoff file.');entries=await readZip(entries['domino-de-barrio-character-data-adapted.zip']);}
 const files:Record<string,string>=Object.create(null);for(const [path,content] of Object.entries(entries)){if(path.endsWith('/'))continue;const prefix='domino-de-barrio-adapted-v1/';const key=path.startsWith(prefix)?path.slice(prefix.length):path;if(!allowedResearchPaths.includes(key))throw new Error('Unknown research file.');if(key in files)throw new Error('Duplicate research path.');files[key]=new TextDecoder('utf-8',{fatal:true}).decode(content);}return parseResearch({version:1,files});}
