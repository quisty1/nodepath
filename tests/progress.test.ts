import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freshProgress,completeLesson,completeMission,totalXp,recordMistake,reviewExercise,streak,dayKey,parseBackup} from '../features/progress/model';
const today='2026-10-25';
test('first completions award XP exactly once',()=>{
 let p=freshProgress('Asia/Tbilisi');p=completeLesson(p,'runtime-loop',today);p=completeLesson(p,'runtime-loop',today);p=completeMission(p,1,today);p=completeMission(p,1,today);assert.equal(totalXp(p),60);assert.equal(p.activity[today].completed,2);
});
test('review intervals advance 1/3/7/14 days then archive; mistakes reset',()=>{
 let p=recordMistake(freshProgress('UTC'),'e1',today);assert.equal(p.reviews.e1.due,'2026-10-26');
 p=reviewExercise(p,'e1',true,'2026-10-26');assert.equal(p.reviews.e1.due,'2026-10-29');
 p=reviewExercise(p,'e1',false,'2026-10-29');assert.equal(p.reviews.e1.stage,0);assert.equal(p.reviews.e1.due,'2026-10-30');
 for(const date of ['2026-10-30','2026-11-02','2026-11-09','2026-11-23'])p=reviewExercise(p,'e1',true,date);
 assert.equal(p.reviews.e1,undefined);
});
test('streak includes yesterday before today has an activity and breaks after a gap',()=>{
 let p=freshProgress('Asia/Tbilisi');for(const d of ['2026-10-23','2026-10-24'])p=completeLesson(p,d,d);assert.equal(streak(p,today),2);assert.equal(streak(p,'2026-10-27'),0);
 assert.equal(dayKey(new Date('2026-10-24T21:00:00Z'),'Asia/Tbilisi'),today);
});
test('backup rejects malformed and future schemas, invalid IDs and unsafe file paths before import',()=>{
 const valid={schemaVersion:1,progress:freshProgress('UTC'),drafts:{}};
 assert.deepEqual(parseBackup(JSON.stringify(valid),[],[]),valid);
 for(const v of [{...valid,schemaVersion:2},{...valid,progress:{...valid.progress,timezone:'bad'}},{...valid,progress:{...valid.progress,completedLessons:['unknown']}},{...valid,drafts:{'mission-1':{files:{'../escape':'x'}}}}])assert.throws(()=>parseBackup(JSON.stringify(v),[],[]));
});
test('a review attempt settles once and an error keeps the next review tomorrow',async()=>{
 const {reviewDecision,applyReviewDecision}=await import('../features/progress/model');let attempt={settled:false,hadMistake:false},p=recordMistake(freshProgress('UTC'),'e1','2026-10-24');
 let d=reviewDecision(attempt,false);attempt=d.state;p=applyReviewDecision(p,'e1',d.action,today);
 d=reviewDecision(attempt,true);attempt=d.state;p=applyReviewDecision(p,'e1',d.action,today);assert.equal(p.reviews.e1.due,'2026-10-26');assert.equal(p.reviews.e1.stage,0);
 const before=JSON.stringify(p);d=reviewDecision(attempt,true);p=applyReviewDecision(p,'e1',d.action,today);assert.equal(JSON.stringify(p),before);
});
test('legacy backups retain completion, XP, reviews and code drafts after question expansion',async()=>{
 const {lessons,lessonIds,exerciseIds}=await import('../features/course/content');
 const oldAnswers=['runtime-loop:0','runtime-loop:1','runtime-loop:2'];
 let p=completeLesson(freshProgress('UTC'),'runtime-loop',today);p={...p,answers:{'runtime-loop':oldAnswers},reviews:{'runtime-loop:1':{stage:1,due:'2026-10-28'}}};
 const original={schemaVersion:1,progress:p,drafts:{'exercise-runtime-concurrency:2':{files:{'src/exercise.ts':'export const saved = 42;'},updatedAt:1}}};
 const restored=parseBackup(JSON.stringify(original),lessonIds,exerciseIds);
 assert.deepEqual(restored,original);assert.equal(totalXp(restored.progress),10);
 const again=completeLesson(restored.progress,'runtime-loop','2026-10-28');assert.equal(totalXp(again),10);assert.equal(again.activity['2026-10-28'],undefined);
 const newId=lessons[0].exercises.find(e=>!oldAnswers.includes(e.id))?.id;
 assert.ok(newId,'expanded lesson must include new questions');
 const newer={...restored,progress:{...p,answers:{'runtime-loop':[...oldAnswers,newId]},reviews:{...p.reviews,[newId]:{stage:0,due:'2026-10-28'}}}};
 assert.deepEqual(parseBackup(JSON.stringify(newer),lessonIds,exerciseIds),newer);
});
