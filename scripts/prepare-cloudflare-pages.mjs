// Convert the previously validated standalone Worker package to Pages advanced mode.
// No cloud calls. If the application changed, rebuild standalone before converting.
import {cp,mkdir,readFile,writeFile,rm,readdir} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const destination=process.argv[2];
if(!destination||!path.isAbsolute(destination))throw new Error('Pass a new absolute staging folder outside the checkout (avoids Wrangler configuration redirect collisions).');
const source=new URL('../.cloudflare-free/',import.meta.url),target=pathToFileURL(path.join(destination,path.sep));
const built=JSON.parse(await readFile(new URL('wrangler.json',source),'utf8'));
await mkdir(target);await mkdir(new URL('public/_worker.js/',target),{recursive:true});
await cp(new URL('../drizzle/',import.meta.url),new URL('drizzle/',target),{recursive:true});
await cp(new URL('client/',source),new URL('public/',target),{recursive:true});
await cp(new URL('server/',source),new URL('public/_worker.js/',target),{recursive:true});
const worker=new URL('public/_worker.js/',target);
await rm(new URL('wrangler.json',worker),{force:true});
// Preserve the SSR environment's back-reference after renaming the root module.
const ssr=new URL('ssr/index.js',worker);
await writeFile(ssr,(await readFile(ssr,'utf8')).replaceAll('import(`../index.js`)','import(`../application.js`)'));

const application=await readFile(new URL('index.js',worker),'utf8');await writeFile(new URL('application.js',worker),application);
const staticPaths=(await readdir(new URL('client/',source),{withFileTypes:true})).filter(x=>x.isFile()&&!x.name.startsWith('.')&&!x.name.startsWith('_')).map(x=>'/'+x.name);
await writeFile(new URL('index.js',worker),`import application from './application.js';
const staticPaths=new Set(${JSON.stringify(staticPaths)});
export default {fetch(request,env,ctx){const path=new URL(request.url).pathname;if(path.startsWith('/_next/static/')||staticPaths.has(path))return env.ASSETS.fetch(request);return application.fetch(request,env,ctx);}};
`);
await writeFile(new URL('public/_routes.json',target),JSON.stringify({version:1,include:['/*'],exclude:['/_next/static/*',...staticPaths]},null,2)+'\n');
await writeFile(new URL('wrangler.json',target),JSON.stringify({name:'domino-de-barrio-free',pages_build_output_dir:'public',compatibility_date:built.compatibility_date,compatibility_flags:built.compatibility_flags,d1_databases:built.d1_databases.map(db=>({...db,migrations_dir:'drizzle'}))},null,2)+'\n');
console.log('Pages advanced-mode artifact prepared at '+destination+'/public; remote D1 ID remains a placeholder. Nothing published.');
