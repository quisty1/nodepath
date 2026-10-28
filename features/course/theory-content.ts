import {z} from 'zod';
import type {Exercise,Lesson,TheoryBlock} from './types';
const authoredQuestion=z.object({kind:z.enum(['choice','bug','fill']),prompt:z.string().min(10),options:z.array(z.string().min(1)).min(3).max(4),answer:z.number().int().nonnegative(),explanation:z.string().min(20),snippet:z.string().optional()}).strict().refine(q=>q.answer<q.options.length&&new Set(q.options).size===q.options.length,'Invalid answer choices');
const draftSchema=z.object({blocks:z.array(z.object({title:z.string().min(3),body:z.string().refine(s=>{const n=s.trim().split(/\s+/).length;return n>=60&&n<=100;},'Theory needs 60–100 words'),example:z.string().min(10),questions:z.array(z.union([z.object({legacyIndex:z.number().int().min(0).max(2)}).strict(),authoredQuestion])).length(2)}).strict()).length(5),sources:z.array(z.object({title:z.string(),url:z.string().url().startsWith('https://')}).strict())}).strict();
/** Validate authored assets once, keeping original IDs independent of display order. */
export function attachTheory(lesson:Lesson,unknownDraft:unknown):Lesson{
 const draft=draftSchema.parse(unknownDraft),usedLegacy=new Set<number>(),exercises:Exercise[]=[];
 const blocks:TheoryBlock[]=draft.blocks.map((block,bi)=>{
  const questions=block.questions.map((q,qi):Exercise=>{
   if('legacyIndex' in q){
    const old=lesson.exercises[q.legacyIndex];
    if(!old||old.kind==='code'||usedLegacy.has(q.legacyIndex))throw new Error(`${lesson.id}: invalid legacy question ${q.legacyIndex}`);
    usedLegacy.add(q.legacyIndex);return old;
   }
   return {...q,id:`${lesson.id}:theory-${bi+1}-${qi+1}`};
  });
  exercises.push(...questions);
  return {id:`${lesson.id}:block-${bi+1}`,title:block.title,body:block.body,example:block.example,exerciseIds:questions.map(q=>q.id)};
 });
 for(const [i,old] of lesson.exercises.entries())if(old.kind!=='code'&&!usedLegacy.has(i))throw new Error(`${lesson.id}: missing legacy question ${i}`);
 const code=lesson.exercises.filter(e=>e.kind==='code');exercises.push(...code);
 const sources=[...lesson.sources,...draft.sources].filter((s,i,all)=>all.findIndex(x=>x.url===s.url)===i);
 return {...lesson,blocks,exercises,sources,minutes:code.length?13:10};
}
