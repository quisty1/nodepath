import {test} from 'node:test';import assert from 'node:assert/strict';
import {attachTheory} from '../features/course/theory-content';
import {runtimeLessons} from '../features/course/runtime-lessons';
const base=runtimeLessons[0];
const question={kind:'choice',prompt:'Как выбрать подходящий API?',options:['Асинхронный I/O','Синхронный I/O','Любой'],answer:0,explanation:'Настоящий асинхронный I/O освобождает event loop во время ожидания.'};
const draft=()=>({blocks:Array.from({length:5},(_,i)=>({title:'Блок '+i,body:Array(65).fill('Понятие').join(' '),example:'await readFile(path);',questions:i===0?[{legacyIndex:0},{legacyIndex:1}]:i===1?[{legacyIndex:2},{...question}]:[{...question},{...question,prompt:'Другой сценарий '+i}]})),sources:[{title:'Node.js',url:'https://nodejs.org/api/fs.html'}]});
test('authored blocks retain legacy identity while assigning distinct stable IDs to new questions',()=>{
 const l=attachTheory(base,draft());assert.equal(l.exercises.length,10);assert.equal(l.blocks.length,5);
 assert.equal(l.exercises[0],base.exercises[0]);assert.equal(l.exercises[1],base.exercises[1]);assert.equal(l.exercises[2],base.exercises[2]);
 assert.equal(l.exercises[3].id,'runtime-loop:theory-2-2');assert.equal(l.blocks[1].exerciseIds[1],l.exercises[3].id);
});
test('invalid authoring cannot silently lose, duplicate, or misclassify legacy questions',()=>{
 const duplicated=draft();duplicated.blocks[1].questions[0]={legacyIndex:0};assert.throws(()=>attachTheory(base,duplicated));
 const missing=draft();missing.blocks[1].questions[0]={...question};assert.throws(()=>attachTheory(base,missing));
 const wrong=draft();wrong.blocks[0].questions[0]={legacyIndex:2};assert.throws(()=>attachTheory(runtimeLessons[2],wrong));
});
