// Build/package only. No login, resource creation, upload or deployment.
import {spawnSync} from 'node:child_process';
import {cp,rm,mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const result=spawnSync(process.execPath,['scripts/run-framework.mjs','build'],{cwd:root,env:{...process.env,DDB_HOSTING_TARGET:'cloudflare-free'},stdio:'inherit'});
if(result.status!==0)process.exit(result.status??1);
const source=new URL('../dist/',import.meta.url),target=new URL('../.cloudflare-free/',import.meta.url);
await rm(target,{recursive:true,force:true});await mkdir(target,{recursive:true});
await cp(new URL('server',source),new URL('server',target),{recursive:true});
await cp(new URL('client',source),new URL('client',target),{recursive:true});
const built=JSON.parse(await readFile(new URL('server/wrangler.json',source),'utf8'));
const config={name:'domino-de-barrio-free',main:'server/index.js',compatibility_date:built.compatibility_date,compatibility_flags:built.compatibility_flags,no_bundle:true,rules:built.rules,workers_dev:true,preview_urls:false,assets:{directory:'client'},d1_databases:[{binding:'DB',database_name:'domino-de-barrio-free',database_id:'00000000-0000-4000-8000-000000000000',migrations_dir:'../drizzle'}],observability:{enabled:false},triggers:{crons:[]}};
await writeFile(new URL('wrangler.json',target),JSON.stringify(config,null,2)+'\n');
console.log('Standalone package prepared in .cloudflare-free. Database ID is deliberately a non-deployable placeholder. No cloud resources changed.');
