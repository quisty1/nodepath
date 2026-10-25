import {test} from 'node:test';import assert from 'node:assert/strict';import {acquireProcess,ownedPreparation} from '../features/practice/ownership';
test('cancelled preparation never launches its continuation',async()=>{
 let resolve!:(value:string)=>void,valid=true,launched=false;const deferred=new Promise<string>(r=>resolve=r);const job=ownedPreparation(()=>deferred,()=>valid).then(()=>{launched=true;});valid=false;resolve('ready');await assert.rejects(()=>job,/остановлен/);assert.equal(launched,false);
});
test('a process arriving after cancellation is killed and cannot become active',async()=>{
 let resolve!:(value:{kill:()=>void})=>void,valid=true,killed=0;const promise=new Promise<{kill:()=>void}>(r=>resolve=r);const result=acquireProcess(promise,()=>valid);valid=false;resolve({kill:()=>{killed++;}});await assert.rejects(()=>result,/остановлен/);assert.equal(killed,1);
});
test('stalled boot reports a deadline and disposes a late environment',async()=>{
 const {withBootDeadline}=await import('../features/practice/ownership');let resolve!:(value:{id:number})=>void,disposed=0;const pending=new Promise<{id:number}>(r=>resolve=r);const result=withBootDeadline(pending,5,()=>{disposed++;});await assert.rejects(()=>result,/загрузилась/);resolve({id:1});await Promise.resolve();await Promise.resolve();assert.equal(disposed,1);
});
