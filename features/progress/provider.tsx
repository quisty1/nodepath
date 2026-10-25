'use client';
import {createContext,useCallback,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {exerciseIds,lessonIds} from '../course/content';
import {freshProgress,validateProgress,dayKey,type Progress} from './model';
const KEY='nodepath-progress-v1';
type Context={progress:Progress;update:(fn:(p:Progress)=>Progress)=>void;ready:boolean;error:string;setError:(e:string)=>void;replace:(p:Progress)=>void;importing:boolean;importMessage:string;runImport:(job:()=>Promise<void>)=>Promise<void>};
const ProgressContext=createContext<Context|null>(null);
export function ProgressProvider({children}:{children:ReactNode}){
 const [progress,setProgress]=useState<Progress>(()=>freshProgress('UTC')),[ready,setReady]=useState(false),[error,setError]=useState('');const blocked=useRef(false);const importLock=useRef(false);const [importing,setImporting]=useState(false),[importMessage,setImportMessage]=useState('');
 useEffect(()=>{try{const raw=localStorage.getItem(KEY);setProgress(raw?validateProgress(JSON.parse(raw),lessonIds,exerciseIds):freshProgress(Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'));}catch{blocked.current=true;setError('Не удалось прочитать сохранённый прогресс. Исходные данные сохранены. Можно продолжить временно или импортировать резервную копию в профиле.');}setReady(true);},[]);
 useEffect(()=>{if(!ready||blocked.current)return;try{localStorage.setItem(KEY,JSON.stringify(progress));}catch{setError('Браузер не сохраняет прогресс. Разреши хранение данных или скачай резервную копию в профиле.');}},[progress,ready]);
 useEffect(()=>{let active=Date.now(),last=Date.now();const touch=()=>{active=Date.now();};document.addEventListener('pointerdown',touch,{passive:true});document.addEventListener('keydown',touch);const timer=setInterval(()=>{const now=Date.now(),seconds=Math.min(15,Math.floor((now-last)/1000));last=now;if(!document.hidden&&now-active<120_000&&/lesson|practice|review/.test(location.hash))setProgress(p=>{const day=dayKey(new Date(),p.timezone),old=p.activity[day]??{seconds:0,completed:0};return {...p,activity:{...p.activity,[day]:{...old,seconds:Math.min(86400,old.seconds+seconds)}}};});},10_000);return()=>{clearInterval(timer);document.removeEventListener('pointerdown',touch);document.removeEventListener('keydown',touch);};},[]);
 const update=useCallback((fn:(p:Progress)=>Progress)=>setProgress(fn),[]);
 const replace=useCallback((p:Progress)=>{localStorage.setItem(KEY,JSON.stringify(p));blocked.current=false;setProgress(p);setError('');},[]);
 const runImport=useCallback(async(job:()=>Promise<void>)=>{if(importLock.current)throw new Error('Импорт уже выполняется');importLock.current=true;setImporting(true);setImportMessage('');try{await job();setImportMessage('Прогресс и черновики восстановлены.');}catch(e){setImportMessage('Копия не импортирована. Текущие данные сохранены. '+(e instanceof Error?e.message:String(e)));throw e;}finally{importLock.current=false;setImporting(false);}},[]);
 return <ProgressContext value={{progress,update,ready,error,setError,replace,importing,importMessage,runImport}}>{children}{importing?<div className="import-overlay" role="dialog" aria-modal="true" aria-label="Восстановление резервной копии"><div><strong>Восстанавливаем прогресс…</strong><p>Сохраняем черновики и обновляем маршрут.</p></div></div>:null}</ProgressContext>;
}
export function useProgress(){const c=useContext(ProgressContext);if(!c)throw new Error('ProgressProvider required');return c;}
