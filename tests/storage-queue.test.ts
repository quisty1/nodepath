import {test} from 'node:test';import assert from 'node:assert/strict';import {WriteQueue} from '../features/progress/storage';
test('draft saves finish before replacement and reads wait for committed writes',async()=>{
 const queue=new WriteQueue(),events:string[]=[];let release!:()=>void;const first=queue.enqueue(async()=>{await new Promise<void>(r=>release=r);events.push('save');});
 await Promise.resolve();const replacement=queue.enqueue(async()=>{events.push('replace');});await Promise.resolve();assert.deepEqual(events,[]);release();await queue.drain();await first;await replacement;assert.deepEqual(events,['save','replace']);
});
