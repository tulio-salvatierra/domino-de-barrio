// Local QA only. Creates independent source copies; never starts servers or deploys.
import {readFileSync,writeFileSync,mkdirSync,symlinkSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const source=fileURLToPath(new URL('../',import.meta.url));
const destination=process.argv[2];
if(!destination||!path.isAbsolute(destination))throw new Error('Pass a new absolute temporary output directory.');
mkdirSync(destination); // Existing paths fail instead of replacing somebody's work.
const commit=execFileSync('git',['rev-parse','HEAD'],{cwd:source,encoding:'utf8'}).trim();
const archive=execFileSync('git',['archive',commit],{cwd:source,maxBuffer:32*1024*1024});
const fixture=readFileSync(new URL('../tests/fixtures/mixed-build-qa.tsx.txt',import.meta.url),'utf8');
for(const flavor of ['A-original','B-activated','C-rollback']){
 const root=path.join(destination,flavor);mkdirSync(root);
 execFileSync('tar',['-x','-C',root],{input:archive});
 symlinkSync(path.join(source,'node_modules'),path.join(root,'node_modules'),'dir');
 mkdirSync(path.join(root,'app/mixed-build-qa'));
 writeFileSync(path.join(root,'app/mixed-build-qa/page.tsx'),fixture.replaceAll('BUILD_LABEL',flavor));
 const onlineFixture=readFileSync(new URL('../tests/fixtures/online-build-qa.tsx.txt',import.meta.url),'utf8');
 mkdirSync(path.join(root,'app/online-build-qa'));
 writeFileSync(path.join(root,'app/online-build-qa/page.tsx'),onlineFixture.replaceAll('BUILD_LABEL',flavor));
 if(flavor!=='A-original'){
  const registry=path.join(root,'lib/characters/revisions.ts');
  const original='export const CHARACTER_REVISIONS=createRevisionRegistry(CHARACTERS,CHARACTERS.map(({id,revision})=>({id,revision})));';
  const text=readFileSync(registry,'utf8');if(!text.includes(original))throw new Error('Registry changed; review the QA fixture before running it again.');
  const active=flavor==='B-activated'?"CHARACTERS.map(({id,revision})=>({id,revision:id==='showman'?2:revision}))":'CHARACTERS.map(({id,revision})=>({id,revision}))';
  writeFileSync(registry,text.replace(original,"const qaRevision={...CHARACTERS[0],revision:2,dialogue:{...CHARACTERS[0].dialogue,slam:['Isolated build fixture']}};\nexport const CHARACTER_REVISIONS=createRevisionRegistry([...CHARACTERS,qaRevision],"+active+");"));
  const writer=path.join(root,'lib/characters/writer-protocol.ts'),writerText=readFileSync(writer,'utf8');
  if(!writerText.includes('STUDIO_WRITER_VERSION=1'))throw new Error('Writer protocol changed; review QA fixture.');
  writeFileSync(writer,writerText.replace('STUDIO_WRITER_VERSION=1','STUDIO_WRITER_VERSION=2'));
 }
}
writeFileSync(path.join(destination,'provenance.json'),JSON.stringify({sourceCommit:commit,flavors:['A-original','B-activated','C-rollback'],syntheticRevision:true,owner:'isolated-mixed-build-v27'},null,2)+'\n');
console.log('Prepared three QA source copies at '+destination+'. Build each separately; serve one at a time on the same loopback origin while keeping earlier tabs open.');
