import {apiRequestSource} from './http-client';
import {acquireProcess,assertOwned,withBootDeadline} from './ownership';
import type { FileSystemTree, WebContainer, WebContainerProcess } from '@webcontainer/api';

export type ProjectFiles = Record<string, string>;
export type RunResult = { exitCode: number; output: string };
export function toTree(files: ProjectFiles): FileSystemTree {
  const root: FileSystemTree = {};
  for (const [path, contents] of Object.entries(files)) {
    const parts = path.split('/');
    if (path.includes('\\') || parts.some(p => !p || p === '..' || p === '.' || ['__proto__','constructor','prototype'].includes(p))) throw new Error('Недопустимый путь проекта');
    let branch = root;
    parts.forEach((name, index) => {
      if (index === parts.length - 1) { branch[name] = { file: { contents } }; return; }
      if (!branch[name]) branch[name] = { directory: {} };
      const entry = branch[name];
      if (!('directory' in entry)) throw new Error('Конфликт путей проекта');
      branch = entry.directory;
    });
  }
  return root;
}
export function runtimeIssue(c: {isolated:boolean;wasm:boolean;shared:boolean}): string | null {
  if (!c.isolated) return 'Открой сайт в отдельной вкладке браузера. Для запуска Node.js требуется изолированная страница (COOP/COEP).';
  if (!c.wasm || !c.shared) return 'Этот браузер не поддерживает среду Node.js. Открой практику в актуальном Chrome или Edge. Материалы и черновики доступны здесь.';
  return null;
}
let boot: Promise<WebContainer> | undefined;
let instance: WebContainer | undefined;
let installed = false;
let installedLock="";
const requests=new Set<WebContainerProcess>();
let active: WebContainerProcess | undefined;
let server: WebContainerProcess | undefined;
let running = false;
let cancelled = false;
let epoch = 0;
export async function container(): Promise<WebContainer> {
  const issue = runtimeIssue({isolated:globalThis.crossOriginIsolated,wasm:typeof WebAssembly !== 'undefined',shared:typeof SharedArrayBuffer !== 'undefined'});
  if (issue) throw new Error(issue);
  if (!boot) {
    const pending=import('@webcontainer/api').then(m => m.WebContainer.boot({coep:'require-corp'}));
    boot=withBootDeadline(pending,45_000,c=>{c.teardown();boot=undefined;}).then(c=>{instance=c;return c;});
    void pending.catch(()=>{boot=undefined;});
  }
  return boot;
}
async function exec(c: WebContainer, command: string, args: string[], log:(s:string)=>void, timeout=60_000): Promise<RunResult> {
  const generation=epoch,current=()=>!cancelled&&epoch===generation;assertOwned(current);
  const p = await acquireProcess(c.spawn(command,args),current); active=p;
  let output = '';
  const stream = p.output.pipeTo(new WritableStream({write(s){ output=(output+s).slice(-100_000);log(s); }}));
  let timedOut=false;
  const timer=setTimeout(()=>{timedOut=true;p.kill();},timeout);
  try {
    const exitCode=await p.exit;
    await stream;
    if(timedOut) throw new Error('Превышено время выполнения. Останови тяжёлую операцию и повтори запуск.');
    if(cancelled) throw new Error('Запуск остановлен');
    return {exitCode,output};
  } finally {clearTimeout(timer);if(active===p)active=undefined;}
}
export async function runFiles(files: ProjectFiles, script: string, log:(s:string)=>void): Promise<RunResult> {
  if (running) throw new Error('Дождись завершения текущего запуска');
  running=true;cancelled=false;const ticket=++epoch;
  try {
    log('Запуск среды Node.js…\n');
    const c=await container();
    if(cancelled||ticket!==epoch) throw new Error('Запуск остановлен');
    server?.kill();server=undefined;for(const p of requests)p.kill();requests.clear();
    log('Подготовка Node.js…\n');
    await c.fs.rm('src',{recursive:true,force:true});
    await c.fs.rm('checks',{recursive:true,force:true});
    await c.fs.rm('dist',{recursive:true,force:true});
    await c.mount(toTree(files));
    assertOwned(()=>!cancelled&&ticket===epoch);
    if(!installed||installedLock!==files['package-lock.json']){
      log('Установка зависимостей…\n');
      const r=await exec(c,'npm',['install','--ignore-scripts','--no-audit','--no-fund'],log,180_000);
      if(r.exitCode!==0) return r;
      installed=true;installedLock=files['package-lock.json']??'';
    }
    return await exec(c,'npm',['run',script],log);
  } finally {running=false;}
}
export async function waitForServer(output:ReadableStream<string>,exit:Promise<number>,log:(s:string)=>void,timeout=30_000):Promise<void>{
 let accumulated='',settled=false,timer:ReturnType<typeof setTimeout>;
 return new Promise<void>((resolve,reject)=>{
  const finish=(error?:Error)=>{if(settled)return;settled=true;clearTimeout(timer);error?reject(error):resolve();};
  timer=setTimeout(()=>finish(new Error('Сервер не запустился за 30 секунд. Проверь логи.')),timeout);
  void output.pipeTo(new WritableStream({write(s){accumulated=(accumulated+s).slice(-500);log(s);if(accumulated.includes('NODEPATH_SERVER_READY'))finish();}})).catch(e=>finish(e instanceof Error?e:new Error(String(e))));
  void exit.then(code=>finish(new Error('Процесс сервера завершился до готовности: '+code)),e=>finish(new Error(String(e))));
 });
}
export async function startServer(log:(s:string)=>void):Promise<void>{
 const generation=epoch,current=()=>!cancelled&&epoch===generation;assertOwned(current);const c=await container();assertOwned(current);server?.kill();
 const p=await acquireProcess(c.spawn('node',['dist/main.js']),current);server=p;
 try{await waitForServer(p.output,p.exit,log);}catch(e){p.kill();if(server===p)server=undefined;throw e;}
}
export async function requestApi(method:string,path:string,body:string,headers:Record<string,string>):Promise<RunResult>{
  if(running)throw new Error('Дождись завершения проверки');
  if(!path.startsWith('/')||path.startsWith('//'))throw new Error('Путь должен начинаться с /');
  const generation=epoch,current=()=>!cancelled&&epoch===generation;assertOwned(current);
  const c=await container();assertOwned(current);
  const file='__nodepath-request-'+crypto.randomUUID()+'.cjs';
  await c.fs.writeFile(file,apiRequestSource(method,path,body,headers));assertOwned(current);
  const p=await acquireProcess(c.spawn('node',[file]),current);requests.add(p);let output='';const timer=setTimeout(()=>p.kill(),12_000);
  try{await p.output.pipeTo(new WritableStream({write(s){output=(output+s).slice(-100_000);}}));assertOwned(current);return {exitCode:await p.exit,output};}finally{clearTimeout(timer);requests.delete(p);await c.fs.rm(file,{force:true}).catch(()=>{});}
}
export function stopRuntime(){cancelled=true;++epoch;active?.kill();server?.kill();server=undefined;for(const p of requests)p.kill();requests.clear();}
export function destroyRuntime(){stopRuntime();instance?.teardown();instance=undefined;boot=undefined;installed=false;}
