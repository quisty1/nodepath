'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,BookOpen,Check,Clock3,Lightbulb,Zap} from 'lucide-react';
import type {Lesson,TheoryBlock} from '@/features/course/types';
import {lessons,modules} from '@/features/course/content';
import {lessonStatus,nextLessonStep} from '@/features/course/lesson-flow';
import {useProgress} from '@/features/progress/provider';
import {completeLesson,dayKey,recordMistake} from '@/features/progress/model';
import {CodeBlock,SourceLink} from './shared';
import ExerciseCard from './exercise';

function Theory({block,index,language}:{block:TheoryBlock;index:number;language:string}){
 return <section className="theory-block" aria-labelledby={block.id}><p className="theory-eyebrow">Понятие {index+1} из 5</p><h2 id={block.id} tabIndex={-1}>{block.title}</h2><div className="lesson-body"><p>{block.body}</p></div><CodeBlock language={language}>{block.example}</CodeBlock></section>;
}
export default function LessonView({lesson:l}:{lesson:Lesson}){
 const {progress,update}=useProgress(),answered=progress.answers[l.id]??[],status=lessonStatus(l,answered);
 const [phase,setPhase]=useState<'study'|'read'|'done'>(status.complete?'read':'study');
 const [step,setStep]=useState(status.firstUnanswered??0),[replay,setReplay]=useState(false),[earnedXp,setEarnedXp]=useState(false);
 const wasDone=useRef(progress.completedLessons.includes(l.id)).current,heading=useRef<HTMLHeadingElement>(null),focusAfterMove=useRef(false);
 const exercise=l.exercises[step],blockIndex=l.blocks.findIndex(b=>b.exerciseIds.includes(exercise.id)),block=l.blocks[blockIndex];
 const next=lessons[lessons.findIndex(x=>x.id===l.id)+1],language=l.moduleId===4?'SQL':'TypeScript';
 useEffect(()=>{update(p=>({...p,currentLesson:l.id}));},[l.id,update]);
 useEffect(()=>{if(focusAfterMove.current){heading.current?.focus();window.scrollTo({top:0,behavior:'instant'});focusAfterMove.current=false;}},[step,phase]);
 function move(){focusAfterMove.current=true;}
 function finish(){setEarnedXp(!progress.completedLessons.includes(l.id));update(p=>completeLesson(p,l.id,dayKey(new Date(),p.timezone)));move();setPhase('done');}
 function resume(){
  if(status.complete&&!progress.completedLessons.includes(l.id)){finish();return;}
  setReplay(status.complete);setStep(status.firstUnanswered??0);move();setPhase('study');
 }
 function advance(){
  const nextStep=replay?(step+1<l.exercises.length?step+1:null):nextLessonStep(l,[...answered,exercise.id],step);
  if(nextStep===null){finish();return;}move();setStep(nextStep);
 }
 return <div className="lesson-layout"><article className="lesson-article">
  <a href="#learn" className="back-link"><ArrowLeft size={16}/>К маршруту</a>
  {phase==='done'?<section className="completion"><span className="completion-icon"><Check size={38}/></span><p className="page-context">Шаг сделан</p><h1 ref={heading} tabIndex={-1}>{earnedXp?'Урок пройден.':'Материал закреплён.'}</h1><p>Ты разобрал тему «{l.title}» и проверил понимание каждого понятия.</p><span className="earned-xp"><Zap size={18}/>{earnedXp?'+10 XP':'10 XP за первое прохождение уже учтены'}</span><div className="completion-actions"><a className="button primary" href={next?'#lesson/'+next.id:'#practice/4'}>{next?'Следующий урок':'К финальной миссии'}<ArrowRight size={16}/></a><button className="button secondary" onClick={()=>{move();setPhase('read');}}>Открыть весь материал</button><a className="text-link" href="#learn">К маршруту</a></div></section>:<>
   <div className="lesson-meta">Раздел {l.moduleId}<span/>{modules[l.moduleId-1].title}<span/><Clock3 size={14}/>{l.minutes} мин</div>
   <h1 ref={heading} tabIndex={-1}>{l.title}</h1><p className="lesson-description">{l.description}</p>
   {wasDone&&!status.complete?<p className="lesson-additions"><BookOpen size={16}/>Добавлены задания. Твой прогресс и XP сохранены.</p>:null}
   <div className="lesson-mode-bar"><span>{phase==='read'?'Весь материал · без заданий':replay?'Повторное прохождение':'Теория → вопрос → разбор'}</span><button className="text-link" onClick={()=>{if(phase==='read')resume();else{move();setPhase('read');}}}>{phase==='read'?(status.complete?'К заданиям':'Продолжить задания'):'Читать весь материал'}</button></div>
   {phase==='read'?<>
    <div className="material-contents" aria-label="Понятия урока">{l.blocks.map((b,i)=><a key={b.id} href={'#'+b.id} onClick={ev=>{ev.preventDefault();const target=document.getElementById(b.id);target?.focus({preventScroll:true});target?.scrollIntoView({behavior:'instant',block:'start'});}}><span>{i+1}</span>{b.title}</a>)}</div>
    {l.blocks.map((b,i)=><Theory key={b.id} block={b} index={i} language={language}/>)}
    <section className="lesson-recap"><h2>Собираем вместе</h2><CodeBlock language={language}>{l.example}</CodeBlock></section>
    <section className="interview-note"><Lightbulb size={21}/><div><h2>На собеседовании</h2><p>{l.interview}</p></div></section>
    <div className="lesson-sources">{l.sources.map(s=><SourceLink key={s.url} {...s}/>)}</div>
    <button className="button primary" onClick={resume}>{status.complete?(progress.completedLessons.includes(l.id)?'Повторить задания':'Завершить урок'):`Продолжить · ${status.answeredCount} из ${status.total}`}<ArrowRight size={16}/></button>
   </>:<>
    <div className="lesson-step-header"><span>{block?`Блок ${blockIndex+1} из ${l.blocks.length}`:'Практика с кодом'}</span><span>Задание {step+1} из {l.exercises.length}</span></div>
    <div className="lesson-answer-progress" role="progressbar" aria-label="Пройдено заданий" aria-valuemin={0} aria-valuemax={status.total} aria-valuenow={status.answeredCount}><span style={{width:`${status.answeredCount/status.total*100}%`}}/></div>
    {block?<Theory block={block} index={blockIndex} language={language}/>:<div className="code-task-intro"><h2>Теперь — небольшой фрагмент кода</h2><p>Теория позади. Примени её в функции и проверь решение настоящими тестами.</p></div>}
    <ExerciseCard key={`${exercise.id}:${replay}`} exercise={exercise} onCorrect={()=>update(p=>({...p,answers:{...p.answers,[l.id]:Array.from(new Set([...(p.answers[l.id]??[]),exercise.id]))}}))} onMistake={()=>update(p=>recordMistake(p,exercise.id,dayKey(new Date(),p.timezone)))} onNext={advance} nextLabel={step===l.exercises.length-1?'Завершить урок':block&&block.exerciseIds[1]===exercise.id?'Следующее понятие':'Следующее задание'}/>
    <section className="interview-note compact-interview"><Lightbulb size={19}/><div><h2>На собеседовании</h2><p>{l.interview}</p></div></section><div className="lesson-sources">{l.sources.map(s=><SourceLink key={s.url} {...s}/>)}</div>
   </>}
  </>}
 </article>{phase!=='done'?<aside className="lesson-aside"><span className="module-icon"><BookOpen size={23}/></span><h2>Пять понятий. По шагам.</h2><p>Короткое объяснение и два вопроса, чтобы понять, а не заучить.</p><ol className="concept-outline">{l.blocks.map((b,i)=>{const complete=b.exerciseIds.every(id=>answered.includes(id));return <li className={phase==='study'&&blockIndex===i?'active':''} key={b.id}><span>{complete?<Check size={12}/>:i+1}</span>{b.title}</li>;})}</ol><div className="aside-divider"/><span className="xp-badge"><Zap size={16}/>10 XP за первое прохождение</span><p className="aside-tip">Ответы сохраняются сразу.<br/>Можно остановиться в любой момент.</p></aside>:null}</div>;
}
