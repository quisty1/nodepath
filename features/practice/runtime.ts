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
let active: WebContainerProcess | undefined;
let server: WebContainerProcess | undefined;
let running = false;
let cancelled = false;
let epoch = 0;
export async function container(): Promise<WebContainer> {
  const issue = runtimeIssue({isolated:globalThis.crossOriginIsolated,wasm:typeof WebAssembly !== 'undefined',shared:typeof SharedArrayBuffer !== 'undefined'});
  if (issue) throw new Error(issue);
  if (!boot) {
    boot = import('@webcontainer/api').then(m => m.WebContainer.boot({coep:'require-corp'})).then(c => {instance=c;return c;}).catch(e => {boot=undefined;throw e;});
  }
  return boot;
}
async function exec(c: WebContainer, command: string, args: string[], log:(s:string)=>void, timeout=60_000): Promise<RunResult> {
  if(cancelled) throw new Error('Запуск остановлен');
  const p = await c.spawn(command,args); active=p;
  let output = '';
  const stream = p.output.pipeTo(new WritableStream({write(s){ output+=s;log(s); }}));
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
    const c=await container();
    if(cancelled||ticket!==epoch) throw new Error('Запуск остановлен');
    server?.kill();server=undefined;
    log('Подготовка Node.js…\n');
    await c.fs.rm('src',{recursive:true,force:true});
    await c.fs.rm('checks',{recursive:true,force:true});
    await c.fs.rm('dist',{recursive:true,force:true});
    await c.mount(toTree(files));
    if(!installed){
      log('Установка зависимостей…\n');
      const r=await exec(c,'npm',['install','--ignore-scripts','--no-audit','--no-fund'],log,180_000);
      if(r.exitCode!==0) return r;
      installed=true;
    }
    return await exec(c,'npm',['run',script],log);
  } finally {running=false;}
}
export async function startServer(log:(s:string)=>void):Promise<void>{
  const c=await container();server?.kill();
  server=await c.spawn('node',['dist/main.js']);
  void server.output.pipeTo(new WritableStream({write:log}));
}
export async function requestApi(method:string,path:string,body:string,headers:Record<string,string>):Promise<RunResult>{
  if(running)throw new Error('Дождись завершения проверки');
  if(!path.startsWith('/')||path.startsWith('//'))throw new Error('Путь должен начинаться с /');
  const c=await container();
  const script=`const r=await fetch(${JSON.stringify('http://127.0.0.1:3000'+path)},{method:${JSON.stringify(method)},headers:${JSON.stringify(headers)},${['GET','HEAD'].includes(method)?'':`body:${JSON.stringify(body)},`}signal:AbortSignal.timeout(10000)});console.log(r.status,r.statusText);console.log(await r.text());`;
  const p=await c.spawn('node',['--input-type=module','-e',script]);let output='';
  await p.output.pipeTo(new WritableStream({write(s){output+=s;}}));
  return {exitCode:await p.exit,output};
}
export function stopRuntime(){cancelled=true;++epoch;active?.kill();server?.kill();server=undefined;}
export function destroyRuntime(){stopRuntime();instance?.teardown();instance=undefined;boot=undefined;installed=false;}
