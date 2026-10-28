export type ChoiceExercise={id:string;kind:'choice'|'bug'|'fill';prompt:string;options:string[];answer:number;explanation:string;snippet?:string};
export type CodeExercise={id:string;kind:'code';prompt:string;starter:string;solution:string;tests:string;explanation:string;hints:string[]};
export type Exercise=ChoiceExercise|CodeExercise;
export type TheoryBlock={id:string;title:string;body:string;example:string;exerciseIds:string[]};
export type Lesson={id:string;moduleId:number;title:string;description:string;minutes:number;body:string[];example:string;interview:string;sources:{title:string;url:string}[];exercises:Exercise[];blocks:TheoryBlock[]};
export type CourseModule={id:number;title:string;description:string;icon:string};
type Question=Omit<ChoiceExercise,'id'>|Omit<CodeExercise,'id'>;
export function q(prompt:string,options:string[],answer:number,explanation:string,kind:ChoiceExercise['kind']='choice',snippet?:string):Question{return {kind,prompt,options,answer,explanation,snippet};}
export function c(prompt:string,starter:string,solution:string,tests:string,explanation:string,hints:string[]):Question{return {kind:'code',prompt,starter,solution,tests,explanation,hints};}
export function lesson(moduleId:number,id:string,title:string,description:string,body:string[],example:string,interview:string,url:string,questions:Question[]):Lesson{return {moduleId,id,title,description,body,example,interview,blocks:[],sources:[{title:new URL(url).hostname==='nodejs.org'?'Node.js — документация':new URL(url).hostname==='docs.nestjs.com'?'NestJS — документация':new URL(url).hostname==='www.postgresql.org'?'PostgreSQL — документация':'Официальный источник',url}],minutes:questions.some(q=>q.kind==='code')?9:6,exercises:questions.map((e,i)=>({...e,id:id+':'+i}))};}
