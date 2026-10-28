import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lessonStatus,nextLessonStep} from '../features/course/lesson-flow';
const sample={exercises:[{id:'a'},{id:'b'},{id:'c'},{id:'d'}]};
test('resume uses exercise IDs and skips answered questions after expanding a lesson',()=>{
 assert.deepEqual(lessonStatus(sample,['a','c']),{answeredCount:2,total:4,firstUnanswered:1,complete:false});
 assert.equal(nextLessonStep(sample,['a','b','c'],1),3);
 assert.equal(nextLessonStep(sample,['a','b','c','d'],3),null);
});
test('only known answers count; an entirely answered lesson has no missing step',()=>{
 assert.deepEqual(lessonStatus(sample,['a','a','unknown']),{answeredCount:1,total:4,firstUnanswered:1,complete:false});
 assert.deepEqual(lessonStatus(sample,['a','b','c','d']),{answeredCount:4,total:4,firstUnanswered:null,complete:true});
 assert.equal(nextLessonStep(sample,['c','d'],3),0);
});
test('spaced review includes the referenced block example without changing saved exercise identity',async()=>{
 const {lessons}=await import('../features/course/content');const {exerciseForReview}=await import('../features/course/lesson-flow');
 const lesson=lessons.find(l=>l.id==='db-transactions')!,question=lesson.exercises.find(e=>e.id==='db-transactions:theory-4-2')!;
 const reviewed=exerciseForReview(lesson,question);assert.equal(reviewed.id,question.id);assert.ok(reviewed.kind!=='code');assert.match(reviewed.snippet??'',/SET available = available - \$2/);
 const code=lesson.exercises.find(e=>e.kind==='code')!;assert.equal(exerciseForReview(lesson,code),code);
 const withSnippet=lessons[0].exercises.find(e=>e.kind!=='code'&&e.snippet)!;assert.equal(exerciseForReview(lessons[0],withSnippet),withSnippet);
});
