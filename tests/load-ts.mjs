import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import ts from 'typescript';
const require=createRequire(import.meta.url),cache=new Map();
export function moduleURL(file){
 const url=new URL(file,import.meta.url);if(cache.has(url.href))return cache.get(url.href);
 if(url.pathname.endsWith('.json')){const result='data:text/javascript;base64,'+Buffer.from('export default '+readFileSync(url,'utf8')).toString('base64');cache.set(url.href,result);return result;}
 let source=readFileSync(url,'utf8').replace(/import\s+type\s+[^;]+;/g,'');
 source=source.replace(/(from\s*|import\s*)(['"])([^'"]+)\2/g,(all,prefix,quote,spec)=>{
  if(spec==='cloudflare:workers')return all;
  const resolved=spec.startsWith('.')?moduleURL(new URL(spec+(/\.(?:[cm]?[jt]sx?|json)$/.test(spec)?'':'.ts'),url)):pathToFileURL(require.resolve(spec)).href;
  return prefix+JSON.stringify(resolved);
 });
 const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText.replace(/from "react\/jsx-runtime"/g,'from '+JSON.stringify(pathToFileURL(require.resolve('react/jsx-runtime')).href));
 const result='data:text/javascript;base64,'+Buffer.from(js).toString('base64');cache.set(url.href,result);return result;
}
