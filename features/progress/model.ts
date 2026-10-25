import {z} from 'zod';
import {toTree,type ProjectFiles} from '../practice/runtime';
export type ReviewItem={stage:number;due:string};
export type Progress={schemaVersion:1;timezone:string;dailyGoal:number;completedLessons:string[];completedMissions:number[];answers:Record<string,string[]>;reviews:Record<string,ReviewItem>;activity:Record<string,{seconds:number;completed:number}>;currentLesson:string|null};
export type Draft={files:ProjectFiles;passedFiles?:ProjectFiles;updatedAt:number};
export type Backup={schemaVersion:1;progress:Progress;drafts:Record<string,Draft>};
export const freshProgress=(timezone:string):Progress=>({schemaVersion:1,timezone,dailyGoal:10,completedLessons:[],completedMissions:[],answers:{},reviews:{},activity:{},currentLesson:null});
export function dayKey(now:Date,timeZone:string):string {const p=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);return ['year','month','day'].map(k=>p.find(v=>v.type===k)!.value).join('-');}
export function addDays(day:string,n:number):string{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function activate(p:Progress,day:string):Progress{return {...p,activity:{...p.activity,[day]:{seconds:p.activity[day]?.seconds??0,completed:(p.activity[day]?.completed??0)+1}}};}
export function completeLesson(p:Progress,id:string,day:string):Progress{if(p.completedLessons.includes(id))return p;return activate({...p,completedLessons:[...p.completedLessons,id],currentLesson:null},day);}
export function completeMission(p:Progress,id:number,day:string):Progress{if(p.completedMissions.includes(id))return p;return activate({...p,completedMissions:[...p.completedMissions,id]},day);}
export const totalXp=(p:Progress)=>p.completedLessons.length*10+p.completedMissions.length*50;
export function recordMistake(p:Progress,id:string,day:string):Progress{return {...p,reviews:{...p.reviews,[id]:{stage:0,due:addDays(day,1)}}};}
export function reviewExercise(p:Progress,id:string,correct:boolean,day:string):Progress{
 if(!correct)return recordMistake(p,id,day);const item=p.reviews[id];if(!item)return p;
 const reviews={...p.reviews};if(item.stage>=3)delete reviews[id];else reviews[id]={stage:item.stage+1,due:addDays(day,[1,3,7,14][item.stage+1])};
 return activate({...p,reviews},day);
}
export function streak(p:Progress,today:string):number{let d=(p.activity[today]?.completed??0)>0?today:addDays(today,-1),count=0;while((p.activity[d]?.completed??0)>0){count++;d=addDays(d,-1);}return count;}
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s=>!Number.isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s);
const strings=z.array(z.string().max(100)).max(200).refine(a=>new Set(a).size===a.length);
const timezone=z.string().max(80).refine(v=>{try{new Intl.DateTimeFormat('en',{timeZone:v});return true;}catch{return false;}});
const progressSchema=z.object({schemaVersion:z.literal(1),timezone,dailyGoal:z.number().int().min(5).max(60),completedLessons:strings,completedMissions:z.array(z.number().int().min(1).max(4)).max(4).refine(a=>new Set(a).size===a.length),answers:z.record(strings),reviews:z.record(z.object({stage:z.number().int().min(0).max(3),due:date}).strict()),activity:z.record(z.object({seconds:z.number().int().min(0).max(86400),completed:z.number().int().min(0).max(10000)}).strict()),currentLesson:z.string().max(100).nullable()}).strict();
const files=z.record(z.string().max(100_000)).refine(v=>Object.keys(v).length<=40&&Object.keys(v).every(k=>/^src\/[a-zA-Z0-9_./-]+\.ts$/.test(k)));
const draftSchema=z.object({files,passedFiles:files.optional(),updatedAt:z.number().finite().nonnegative()}).strict();
export function validateProgress(value:unknown,lessonIds:string[],exerciseIds:string[]):Progress{
 const p=progressSchema.parse(value);const lessons=new Set(lessonIds),exercises=new Set(exerciseIds);
 if(p.completedLessons.some(k=>!lessons.has(k))||p.currentLesson!==null&&!lessons.has(p.currentLesson)||Object.keys(p.answers).some(k=>!lessons.has(k))||Object.values(p.answers).some(a=>a.some(k=>!exercises.has(k)))||Object.keys(p.reviews).some(k=>!exercises.has(k))||Object.keys(p.activity).some(k=>!date.safeParse(k).success))throw new Error('В резервной копии есть неизвестные уроки, задания или даты');
 for(const [id,answers] of Object.entries(p.answers))if(answers.some(a=>!a.startsWith(id+':')))throw new Error('Задание не принадлежит уроку');
 for(const id of p.completedMissions)if(id>1&&!p.completedMissions.includes(id-1))throw new Error('Нарушен порядок миссий');
 return p;
}
export function parseBackup(text:string,lessonIds:string[],exerciseIds:string[]):Backup{
 if(text.length>5_000_000)throw new Error('Файл слишком большой: максимум 5 МБ');
 const parsed=z.object({schemaVersion:z.literal(1),progress:z.unknown(),drafts:z.record(draftSchema).refine(v=>Object.keys(v).every(k=>(/^(mission-[1-4]|exercise-[a-z0-9-]+:[0-2])$/.test(k))))}).strict().parse(JSON.parse(text));
 const progress=validateProgress(parsed.progress,lessonIds,exerciseIds);
 for(const key of Object.keys(parsed.drafts)){if(key.startsWith('exercise-')&&!exerciseIds.includes(key.slice(9)))throw new Error('Неизвестное задание в черновиках');}
 for(const d of Object.values(parsed.drafts)){toTree(d.files);if(d.passedFiles)toTree(d.passedFiles);}
 return {schemaVersion:1,progress,drafts:parsed.drafts};
}
export type ReviewAttempt={settled:boolean;hadMistake:boolean};
export type ReviewAction='ignore'|'reset'|'retain'|'advance';
export function reviewDecision(state:ReviewAttempt,correct:boolean):{state:ReviewAttempt;action:ReviewAction}{
 if(state.settled)return {state,action:'ignore'};
 if(!correct)return {state:{settled:false,hadMistake:true},action:'reset'};
 return {state:{...state,settled:true},action:state.hadMistake?'retain':'advance'};
}
export function applyReviewDecision(p:Progress,id:string,action:ReviewAction,day:string):Progress{
 if(action==='ignore')return p;if(action==='reset')return recordMistake(p,id,day);if(action==='retain')return activate(recordMistake(p,id,day),day);return reviewExercise(p,id,true,day);
}
