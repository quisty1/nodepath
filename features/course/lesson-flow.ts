/** ID-based progression preserves old answers when lesson content grows or moves. */
type QuestionList={exercises:readonly {id:string}[]};
export function lessonStatus(lesson:QuestionList,answers:readonly string[]){
 const known=new Set(answers),first=lesson.exercises.findIndex(e=>!known.has(e.id));
 return {answeredCount:lesson.exercises.filter(e=>known.has(e.id)).length,total:lesson.exercises.length,firstUnanswered:first<0?null:first,complete:first<0};
}
export function nextLessonStep(lesson:QuestionList,answers:readonly string[],current:number):number|null{
 const known=new Set(answers);
 const after=lesson.exercises.findIndex((e,i)=>i>current&&!known.has(e.id));
 return after>=0?after:lessonStatus(lesson,answers).firstUnanswered;
}
import type {Exercise,Lesson} from './types';
/** A review card must carry the example that its question refers to. */
export function exerciseForReview(lesson:Lesson|undefined,exercise:Exercise):Exercise{
 if(exercise.kind==='code'||exercise.snippet)return exercise;
 const block=lesson?.blocks.find(b=>b.exerciseIds.includes(exercise.id));
 return block?{...exercise,snippet:block.example}:exercise;
}
