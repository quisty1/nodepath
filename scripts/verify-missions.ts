import {mkdirSync,writeFileSync,readFileSync,rmSync,existsSync,copyFileSync} from 'node:fs';import {resolve,dirname} from 'node:path';import {spawnSync} from 'node:child_process';import {missionSources,missionChecks} from '../features/practice/missions';import {compilerConfig} from '../features/practice/bootstrap';import {exercises} from '../features/course/content';
const root=resolve('work/mission-harness');let failed=false;
mkdirSync(root,{recursive:true});const lock=readFileSync('public/runtime/package-lock.json','utf8'),marker=resolve(root,'.verified-lock');
if(!existsSync(resolve(root,'node_modules/.bin/tsc'))||!existsSync(marker)||readFileSync(marker,'utf8')!==lock){
 for(const name of ['package.json','package-lock.json'])copyFileSync(resolve('public/runtime',name),resolve(root,name));
 const install=spawnSync('npm',['ci','--ignore-scripts','--no-audit','--no-fund'],{cwd:root,encoding:'utf8'});if(install.status!==0){console.error(install.stdout+install.stderr);process.exit(1);}writeFileSync(marker,lock);
}
for(let stage=1;stage<=4;stage++)for(const solution of [false,true]){
 const folder=resolve(root,`mission-${stage}-${solution?'solution':'starter'}`);mkdirSync(folder,{recursive:true});
 const files={...missionSources(stage,solution),'tsconfig.json':compilerConfig,'package.json':readFileSync('public/runtime/package.json','utf8'),'checks/mission.cjs':missionChecks(stage)};
 for(const [p,text]of Object.entries(files)){const path=resolve(folder,p);mkdirSync(dirname(path),{recursive:true});writeFileSync(path,text);}
 const build=spawnSync(resolve(root,'node_modules/.bin/tsc'),[],{cwd:folder,encoding:'utf8'});
 if(build.status!==0){console.log(`FAIL compile stage ${stage} ${solution?'solution':'starter'}\n${build.stdout}${build.stderr}`);failed=true;continue;}
 const run=spawnSync(process.execPath,['--test','checks/mission.cjs'],{cwd:folder,encoding:'utf8',timeout:60_000});
 writeFileSync(resolve(folder,'test-output.txt'),run.stdout+run.stderr);
 const passed=run.status===0;
 if(passed!==solution){failed=true;console.log(`FAIL stage ${stage}: expected ${solution?'pass':'fail'}\n${run.stdout.slice(-8000)}${run.stderr}`);}else console.log(`PASS stage ${stage} ${solution?'reference passes all checks':'starter fails acceptance checks'}`);
}
const mini=resolve(root,'mini');mkdirSync(mini,{recursive:true});
for(const e of exercises){if(e.kind!=='code')continue;
 const folder=resolve(mini,e.id.replace(':','-'));mkdirSync(resolve(folder,'src'),{recursive:true});mkdirSync(resolve(folder,'checks'),{recursive:true});
 writeFileSync(resolve(folder,'tsconfig.json'),compilerConfig);writeFileSync(resolve(folder,'src/exercise.ts'),e.solution);writeFileSync(resolve(folder,'checks/exercise.cjs'),`const {test}=require('node:test');const assert=require('node:assert/strict');const subject=require('../dist/exercise');test('exercise',async()=>{${e.tests}});`);
 const build=spawnSync(resolve(root,'node_modules/.bin/tsc'),[],{cwd:folder,encoding:'utf8'});const run=build.status===0?spawnSync(process.execPath,['--test','checks/exercise.cjs'],{cwd:folder,encoding:'utf8'}):build;
 if(run.status!==0){failed=true;console.log('FAIL mini '+e.id+'\n'+run.stdout+run.stderr);}else console.log('PASS mini '+e.id);
}
if(failed)process.exitCode=1;
