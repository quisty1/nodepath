import {test} from 'node:test';import assert from 'node:assert/strict';
import {lessons,modules} from '../features/course/content';
import legacy from './fixtures/legacy-exercises.json';
test('course has 320 theory questions in five meaningful blocks per lesson and eight code tasks',()=>{
 assert.equal(lessons.length,32);assert.equal(modules.length,8);assert.equal(new Set(lessons.map(l=>l.id)).size,32);
 for(const m of modules)assert.equal(lessons.filter(l=>l.moduleId===m.id).length,4);
 const ids=new Set<string>();let theory=0,code=0;
 for(const l of lessons){
  assert.equal(l.blocks.length,5,l.id);const linked=l.blocks.flatMap(b=>b.exerciseIds);
  assert.equal(new Set(linked).size,10,l.id);assert.equal(l.exercises.filter(e=>e.kind!=='code').length,10,l.id);
  for(const b of l.blocks){const words=b.body.trim().split(/\s+/).length;assert.ok(words>=60&&words<=100,`${l.id}/${b.title}: ${words} words`);assert.ok(b.example.trim().length>10);assert.equal(b.exerciseIds.length,2);assert.ok(b.exerciseIds.every(id=>l.exercises.some(e=>e.id===id&&e.kind!=='code')));}
  assert.deepEqual(l.exercises.filter(e=>e.kind!=='code').map(e=>e.id),linked);
  assert.ok(l.interview.length>40);assert.ok(l.sources.every(s=>s.url.startsWith('https://')));
  for(const e of l.exercises){assert.ok(!ids.has(e.id),e.id);ids.add(e.id);if(e.kind==='code'){code++;assert.ok(e.tests.length>50);assert.notEqual(e.starter,e.solution);}else{theory++;assert.ok(e.answer>=0&&e.answer<e.options.length,e.id);assert.equal(new Set(e.options).size,e.options.length,e.id);assert.ok(e.explanation.length>0,e.id);}}
 }
 assert.equal(theory,320);assert.equal(code,8);
});
test('all existing exercise IDs, questions and executable solutions survive expansion',()=>{
 const actual=new Map(lessons.flatMap(l=>l.exercises).map(e=>[e.id,e]));
 for(const old of legacy)assert.deepEqual(JSON.parse(JSON.stringify(actual.get(old.id))),old,old.id);
});
