import {test} from 'node:test';import assert from 'node:assert/strict';
import {lessons,modules} from '../features/course/content';
test('complete course has 32 unique lessons, three authored exercises each, eight balanced modules',()=>{
 assert.equal(lessons.length,32);assert.equal(modules.length,8);assert.equal(new Set(lessons.map(l=>l.id)).size,32);
 for(const m of modules)assert.equal(lessons.filter(l=>l.moduleId===m.id).length,4);
 const ids=new Set<string>();
 for(const l of lessons){assert.equal(l.exercises.length,3);assert.ok(l.body.join('').length>180);assert.ok(l.example.length>40);assert.ok(l.interview.length>40);assert.ok(l.sources.every(s=>s.url.startsWith('https://')));for(const e of l.exercises){assert.ok(!ids.has(e.id));ids.add(e.id);if(e.kind==='code'){assert.ok(e.tests.length>50);assert.notEqual(e.starter,e.solution);}else{assert.ok(e.answer>=0&&e.answer<e.options.length);assert.equal(new Set(e.options).size,e.options.length);}}}
 assert.ok(lessons.flatMap(l=>l.exercises).filter(e=>e.kind==='code').length>=8);
});
