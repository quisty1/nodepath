import {test} from 'node:test';
import assert from 'node:assert/strict';
import {withIsolation} from '../lib/isolation';
test('worker returns isolation headers without losing response status or body',async()=>{
 const r=withIsolation(new Response('hello',{status:201,headers:{'content-type':'text/html','x-existing':'keep'}}));
 assert.equal(r.headers.get('Cross-Origin-Opener-Policy'),'same-origin');
 assert.equal(r.headers.get('Cross-Origin-Embedder-Policy'),'require-corp');
 assert.equal(r.headers.get('x-existing'),'keep');assert.equal(r.status,201);assert.equal(await r.text(),'hello');
});
