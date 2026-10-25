import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toTree, runtimeIssue } from '../features/practice/runtime';
test('mount preserves multi-file source paths', () => {
  const tree = toTree({'src/main.ts':'hello','package.json':'{}'});
  assert.deepEqual(tree['src'], {directory:{'main.ts':{file:{contents:'hello'}}}});
});
test('imported project cannot escape its root', () => {
  for (const path of ['../escape.ts','/etc/passwd','src/../../escape','__proto__/x','src\\bad.ts']) {
    assert.throws(() => toTree({[path]:'unsafe'}));
  }
});
test('missing isolation produces actionable incompatibility instead of pass', () => {
  assert.match(runtimeIssue({isolated:false,wasm:true,shared:true})!, /отдельной вкладке/);
  assert.equal(runtimeIssue({isolated:true,wasm:true,shared:true}), null);
});
test('server readiness waits for actual ready output and rejects startup failure',async()=>{
 const {waitForServer}=await import('../features/practice/runtime');
 let emit!:(s:string)=>void;const stream=new ReadableStream<string>({start(c){emit=s=>c.enqueue(s);}});
 const never=new Promise<number>(()=>{});let ready=false;const p=waitForServer(stream,never,()=>{},1000).then(()=>{ready=true;});
 await Promise.resolve();assert.equal(ready,false);emit('NODEPATH_SERVER_');await Promise.resolve();assert.equal(ready,false);emit('READY\n');await p;assert.equal(ready,true);
 await assert.rejects(()=>waitForServer(new ReadableStream({start(c){c.close();}}),Promise.resolve(1),()=>{},1000),/завершился/);
});
